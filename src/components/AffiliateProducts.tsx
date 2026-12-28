import type { AffiliateProduct } from '@/lib/affiliateProducts'
import AffiliateProductLink from './AffiliateProductLink'
import ImageThumbnail from './ImageThumbnail'

export default function AffiliateProducts({ products }: { products: AffiliateProduct[] }) {
  if (products.length === 0) return null

  return (
    <section className="rounded-[4px] bg-white p-[20px_18px] shadow-[0_1px_3px_rgba(35,28,23,0.06)] md:p-[26px_24px]">
      <h2 className="mb-4 text-2xl font-medium text-[#231C17]">이런 상품은 어떠세요?</h2>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {products.map((p) => (
          <AffiliateProductLink
            key={p.id}
            productId={p.id}
            href={p.link_url}
            className="flex flex-col overflow-hidden rounded-[4px] border border-[#EADFD8] transition-shadow hover:shadow-[0_6px_16px_rgba(35,28,23,0.08)]"
          >
            <div className="aspect-square w-full bg-[#FFF1EA]">
              <ImageThumbnail src={p.image_url} alt={p.title} className="h-full w-full object-cover" />
            </div>
            <div className="flex flex-1 flex-col gap-1 p-3">
              <p className="line-clamp-2 text-sm font-medium text-[#3A322C]">{p.title}</p>
              {p.price_text && (
                <p className="mt-auto text-sm font-bold text-brand-primary-hover">{p.price_text}</p>
              )}
            </div>
          </AffiliateProductLink>
        ))}
      </div>
      <p className="mt-3 text-xs text-gray-400">
        이 페이지는 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.
      </p>
    </section>
  )
}
