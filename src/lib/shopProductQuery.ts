// 굿즈샵 상품 검색·정렬·페이지 나누기 규칙. (예전엔 브라우저가 전체 상품을 받아서 하던 일을 서버로 옮긴 것)
export interface ShopGridProduct {
  id: string
  title: string
  price_text: string | null
  image_url: string | null
  link_url: string
  is_rocket?: boolean | null
  is_free_shipping?: boolean | null
}

export type ShopSort = 'default' | 'price_asc' | 'price_desc'

export interface ShopProductPage {
  items: ShopGridProduct[]
  /** 검색 조건에 맞는 전체 상품 수 */
  total: number
}

export const SHOP_PAGE_SIZE = 20
export const SHOP_QUERY_MAX = 50

/** "10,900원" 같은 텍스트에서 숫자만 뽑아낸다. 파싱 실패(빈 값·숫자 없음) 시 null. */
function parsePriceNumber(priceText: string | null): number | null {
  if (!priceText) return null
  const digits = priceText.replace(/[^0-9]/g, '')
  if (!digits) return null
  const n = parseInt(digits, 10)
  return Number.isNaN(n) ? null : n
}

export function queryShopProducts(
  products: ShopGridProduct[],
  { q = '', sort = 'default', page = 1 }: { q?: string; sort?: ShopSort; page?: number },
): ShopProductPage {
  const needle = q.trim().toLowerCase()
  let list = needle ? products.filter((p) => p.title.toLowerCase().includes(needle)) : products

  if (sort !== 'default') {
    // 가격 미상(null)인 상품은 정렬 방향과 무관하게 항상 맨 뒤로 보낸다.
    const withPrice: [ShopGridProduct, number][] = []
    const withoutPrice: ShopGridProduct[] = []
    for (const p of list) {
      const price = parsePriceNumber(p.price_text)
      if (price === null) withoutPrice.push(p)
      else withPrice.push([p, price])
    }
    withPrice.sort((a, b) => (sort === 'price_asc' ? a[1] - b[1] : b[1] - a[1]))
    list = [...withPrice.map(([p]) => p), ...withoutPrice]
  }

  const totalPages = Math.max(1, Math.ceil(list.length / SHOP_PAGE_SIZE))
  const current = Math.min(Math.max(1, page), totalPages)
  return { items: list.slice((current - 1) * SHOP_PAGE_SIZE, current * SHOP_PAGE_SIZE), total: list.length }
}
