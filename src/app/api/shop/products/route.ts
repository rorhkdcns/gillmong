import { NextRequest, NextResponse } from 'next/server'
import { getShopProductsByScope } from '@/lib/shopProducts'
import { queryShopProducts, SHOP_QUERY_MAX, type ShopSort } from '@/lib/shopProductQuery'

const NO_STORE = { 'Cache-Control': 'no-store' }

// GET /api/shop/products?category=&sub=&q=&sort=&page=&v=
// 굿즈샵에서 검색·정렬·페이지 이동을 했을 때 해당 20개만 돌려준다. 공개 상품 정보만 다루므로 CDN 캐시 가능.
export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams
  const sort = sp.get('sort')
  const page = Number(sp.get('page') ?? 1)
  try {
    const list = await getShopProductsByScope(
      { category: sp.get('category') || undefined, sub: sp.get('sub') || undefined },
      sp.get('v'),
    )
    if (!list) return NextResponse.json({ error: '카테고리를 찾을 수 없습니다.' }, { status: 404, headers: NO_STORE })

    const result = queryShopProducts(list.products, {
      q: (sp.get('q') ?? '').slice(0, SHOP_QUERY_MAX),
      sort: (sort === 'price_asc' || sort === 'price_desc' ? sort : 'default') satisfies ShopSort,
      page: Number.isInteger(page) ? page : 1,
    })
    // 요청한 버전과 실제 목록이 같을 때만 오래 캐시한다(다르면 갱신 직후이므로 짧게).
    const maxAge = sp.get('v') === list.version ? 86400 : 60
    return NextResponse.json(result, { headers: { 'Cache-Control': `public, max-age=0, s-maxage=${maxAge}` } })
  } catch (e) {
    console.error('[shop/products]', e instanceof Error ? e.message : e)
    return NextResponse.json({ error: '상품을 불러오지 못했습니다.' }, { status: 500, headers: NO_STORE })
  }
}
