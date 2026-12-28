import { cache } from 'react'
import type { Metadata } from 'next'
import Link from '@/components/IntentLink'
import { notFound } from 'next/navigation'
import { getShopCategory, getShopSubcategory, loadShopProducts } from '@/lib/shopProducts'
import { SHOP_PAGE_SIZE } from '@/lib/shopProductQuery'
import ShopProductGrid from '@/components/ShopProductGrid'

const getCategory = cache(getShopCategory)
const getSubcategory = cache(getShopSubcategory)

export async function generateMetadata({
  params,
}: {
  params: Promise<{ category: string; sub: string }>
}): Promise<Metadata> {
  const { category, sub } = await params
  const cat = await getCategory(category)
  if (!cat) return {}
  const subcat = await getSubcategory(cat.id, sub)
  if (!subcat) return {}

  const title = `${subcat.name} - 길몽상점 굿즈샵`
  const description = `${cat.name} > ${subcat.name} 카테고리의 추천 상품을 만나보세요.`
  return { title, description, openGraph: { title, description } }
}

export const revalidate = 86400

// 빈 배열 = 빌드 때는 만들지 않고, 첫 방문 때 1번 만들어 캐시한다. 이 함수가 없으면
// revalidate를 적어놔도 캐시되지 않고 요청마다 서버에서 새로 만들어진다.
export function generateStaticParams() {
  return []
}

export default async function ShopSubcategoryPage({
  params,
}: {
  params: Promise<{ category: string; sub: string }>
}) {
  const { category, sub } = await params
  const cat = await getCategory(category)
  if (!cat) notFound()
  const subcat = await getSubcategory(cat.id, sub)
  if (!subcat) notFound()

  const { products, version } = await loadShopProducts({ subcategoryId: subcat.id })

  return (
    <>
      {/* 작은 히어로 */}
      <div className="rounded-[4px] bg-brand-ink px-6 py-6 md:px-8 md:py-7">
        <nav className="mb-1.5 text-xs text-white/70">
          <Link href="/shop" className="hover:text-white">굿즈샵</Link>
          <span className="mx-1.5">›</span>
          <Link href={`/shop/${cat.slug}`} className="hover:text-white">{cat.name}</Link>
          <span className="mx-1.5">›</span>
          <span>{subcat.name}</span>
        </nav>
        <h1 className="text-2xl font-bold text-white md:text-3xl">{subcat.name}</h1>
      </div>

      {/* 상품 그리드 */}
      <ShopProductGrid
        firstPage={products.slice(0, SHOP_PAGE_SIZE)}
        total={products.length}
        version={version}
        category={cat.slug}
        sub={subcat.slug}
      />
    </>
  )
}
