import type { Metadata } from 'next'
import { loadShopProducts } from '@/lib/shopProducts'
import { SHOP_PAGE_SIZE } from '@/lib/shopProductQuery'
import ShopProductGrid from '@/components/ShopProductGrid'

export const metadata: Metadata = {
  title: '굿즈샵',
  description: '길몽상점이 엄선한 재물운·행운 아이템을 카테고리별로 만나보세요.',
  openGraph: {
    title: '굿즈샵 | 길몽상점',
    description: '길몽상점이 엄선한 재물운·행운 아이템을 카테고리별로 만나보세요.',
  },
}

export const revalidate = 86400

export default async function ShopPage() {
  const { products, version } = await loadShopProducts()

  return (
    <>
      {/* 작은 히어로 — 메인 홈 히어로(HeroSlider)와는 별개의, 훨씬 작은 고정 배너 */}
      <div className="rounded-[4px] bg-brand-ink px-6 py-6 md:px-8 md:py-7">
        <h1 className="text-2xl font-bold text-white md:text-3xl">굿즈샵</h1>
        <p className="mt-1.5 text-sm text-white/85">
          길몽상점이 엄선한 아이템을 카테고리별로 만나보세요.
        </p>
      </div>

      {/* 첫 화면 20개만 담아 보내고, 나머지는 검색·정렬·페이지 이동 때 필요한 만큼만 받는다 */}
      <ShopProductGrid firstPage={products.slice(0, SHOP_PAGE_SIZE)} total={products.length} version={version} />
    </>
  )
}
