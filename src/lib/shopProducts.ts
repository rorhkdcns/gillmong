import { createHash } from 'crypto'
import { unstable_cache } from 'next/cache'
import { createAdminClient } from '@/lib/supabase/admin'
import { fetchAllRows } from '@/lib/fetchAll'
import { dedupeProducts } from '@/lib/dedupeProducts'
import type { ShopGridProduct } from '@/lib/shopProductQuery'

export interface ShopNode {
  id: string
  name: string
  slug: string
}

export interface ShopScope {
  category?: string
  sub?: string
}

// 조회 실패를 "없음"으로 처리하면 빈 화면/404가 하루 동안 캐시되므로, 실패는 반드시 예외로 올린다.
// (예외가 나면 Next.js가 직전에 정상 생성된 페이지를 계속 보여준다)
export async function getShopCategory(slug: string): Promise<ShopNode | null> {
  const { data, error } = await createAdminClient()
    .from('shop_categories')
    .select('id, name, slug')
    .eq('slug', slug)
    .eq('is_active', true)
    .maybeSingle()
  if (error) throw new Error(`shop_categories 조회 실패: ${error.message}`)
  return data
}

export async function getShopSubcategory(categoryId: string, slug: string): Promise<ShopNode | null> {
  const { data, error } = await createAdminClient()
    .from('shop_subcategories')
    .select('id, name, slug')
    .eq('category_id', categoryId)
    .eq('slug', slug)
    .eq('is_active', true)
    .maybeSingle()
  if (error) throw new Error(`shop_subcategories 조회 실패: ${error.message}`)
  return data
}

export interface ShopProductList {
  products: ShopGridProduct[]
  /** 목록 내용으로 만든 버전. 내용이 바뀌면 값이 바뀌어 옛 CDN 캐시를 자동으로 피해간다. */
  version: string
}

export async function loadShopProducts(filter: { categoryId?: string; subcategoryId?: string } = {}): Promise<ShopProductList> {
  const admin = createAdminClient()
  const { data, error } = await fetchAllRows<ShopGridProduct>((from, to) => {
    let q = admin
      .from('affiliate_products')
      .select('id, title, price_text, image_url, link_url, is_rocket, is_free_shipping')
      .eq('is_active', true)
    if (filter.categoryId) q = q.eq('shop_category_id', filter.categoryId)
    if (filter.subcategoryId) q = q.eq('shop_subcategory_id', filter.subcategoryId)
    return q
      .order('sort_order', { ascending: true })
      .order('id', { ascending: true })
      .range(from, to)
  })
  if (error) throw new Error(`affiliate_products 조회 실패: ${error}`)
  const products = dedupeProducts(data)
  const version = createHash('sha1').update(JSON.stringify(products)).digest('hex').slice(0, 10)
  return { products, version }
}

// 검색·정렬 API가 요청마다 전체 상품을 DB에서 다시 읽지 않도록 서버 메모리에 잠깐 보관한다.
// (목록이 2MB를 넘어 Next.js 데이터 캐시에는 들어가지 않는다) 공개 상품 정보뿐이라 사용자별 데이터는 없다.
const MEMO_TTL_MS = 10 * 60 * 1000
const MEMO_MIN_AGE_MS = 60 * 1000
const memo = new Map<string, ShopProductList & { at: number }>()

/** 범위에 맞는 상품 목록. 존재하지 않는 카테고리면 null. */
export async function getShopProductsByScope(scope: ShopScope, wantedVersion: string | null): Promise<ShopProductList | null> {
  const key = `${scope.category ?? ''}/${scope.sub ?? ''}`
  const hit = memo.get(key)
  if (hit) {
    const age = Date.now() - hit.at
    const fresh = hit.version === wantedVersion ? age < MEMO_TTL_MS : age < MEMO_MIN_AGE_MS
    if (fresh) return hit
  }

  let filter: { categoryId?: string; subcategoryId?: string } = {}
  if (scope.category) {
    const cat = await getShopCategory(scope.category)
    if (!cat) return null
    filter = { categoryId: cat.id }
    if (scope.sub) {
      const sub = await getShopSubcategory(cat.id, scope.sub)
      if (!sub) return null
      filter = { subcategoryId: sub.id }
    }
  }
  const list = await loadShopProducts(filter)
  memo.set(key, { ...list, at: Date.now() })
  return list
}

// 공개 화면(굿즈샵)에서 카테고리/하위카테고리를 노출하는 최소 발행 상품 수.
// 상품이 얼마 안 되는 카테고리까지 다 보여주면 사이드바가 휑해 보여서 도입.
// 관리자 화면(/admin/shop-products)에는 적용하지 않는다 — 그쪽은 카테고리를
// 전부 봐야 상품을 채워 넣을 곳을 찾을 수 있기 때문.
const MIN_PRODUCTS_TO_SHOW = 10

/** 굿즈샵 사이드바 메뉴. 상품 전체를 세는 조회라 결과만 캐시해 모든 샵 페이지가 함께 쓴다. */
export const getShopNavigation = unstable_cache(
  async (): Promise<{ categories: ShopNode[]; subcategoriesByCategory: Record<string, ShopNode[]> }> => {
    const admin = createAdminClient()
    const [cats, subs, rows] = await Promise.all([
      admin.from('shop_categories').select('id, name, slug').eq('is_active', true).order('sort_order', { ascending: true }),
      admin.from('shop_subcategories').select('id, name, slug, category_id').eq('is_active', true).order('sort_order', { ascending: true }),
      fetchAllRows<{ shop_category_id: string | null; shop_subcategory_id: string | null }>((from, to) =>
        admin
          .from('affiliate_products')
          .select('shop_category_id, shop_subcategory_id')
          .eq('is_active', true)
          .order('id', { ascending: true })
          .range(from, to)
      ),
    ])
    const failed = cats.error?.message ?? subs.error?.message ?? rows.error
    if (failed) throw new Error(`굿즈샵 메뉴 조회 실패: ${failed}`)

    // 하위카테고리 상품도 부모의 shop_category_id를 함께 갖고 있으므로(등록 시 항상 같이 저장됨),
    // shop_category_id 기준 카운트만으로 "카테고리 직접 상품 + 하위카테고리 상품 합계"가 된다.
    const counts: Record<string, number> = {}
    for (const p of rows.data) {
      if (p.shop_category_id) counts[p.shop_category_id] = (counts[p.shop_category_id] ?? 0) + 1
      if (p.shop_subcategory_id) counts[p.shop_subcategory_id] = (counts[p.shop_subcategory_id] ?? 0) + 1
    }

    const subcategoriesByCategory: Record<string, ShopNode[]> = {}
    for (const s of subs.data ?? []) {
      if ((counts[s.id] ?? 0) < MIN_PRODUCTS_TO_SHOW) continue
      ;(subcategoriesByCategory[s.category_id] ??= []).push({ id: s.id, name: s.name, slug: s.slug })
    }
    return {
      categories: (cats.data ?? []).filter((c) => (counts[c.id] ?? 0) >= MIN_PRODUCTS_TO_SHOW),
      subcategoriesByCategory,
    }
  },
  ['shop-navigation'],
  { revalidate: 86400, tags: ['shop'] },
)
