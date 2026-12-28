'use client'

import { useEffect, useState } from 'react'
import ImageThumbnail from './ImageThumbnail'
import AffiliateProductLink from './AffiliateProductLink'
import { SHOP_PAGE_SIZE, SHOP_QUERY_MAX, type ShopGridProduct, type ShopProductPage, type ShopSort as SortOption } from '@/lib/shopProductQuery'

interface Props {
  /** 서버가 미리 담아 보낸 기본순 1페이지 */
  firstPage: ShopGridProduct[]
  /** 이 화면의 전체 상품 수 */
  total: number
  version: string
  category?: string
  sub?: string
}

const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: 'default', label: '기본순' },
  { value: 'price_asc', label: '낮은 가격순' },
  { value: 'price_desc', label: '높은 가격순' },
]

const SEARCH_DELAY_MS = 300

export default function ShopProductGrid({ firstPage, total, version, category, sub }: Props) {
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState<SortOption>('default')
  const [page, setPage] = useState(1)

  function handleQueryChange(value: string) {
    setQuery(value)
    setPage(1)
  }

  function handleSortChange(value: SortOption) {
    setSort(value)
    setPage(1)
  }

  // 전체 상품을 미리 받지 않고, 기본 1페이지를 벗어났을 때 필요한 20개만 서버에서 받아온다.
  const q = query.trim()
  const params = new URLSearchParams({ v: version })
  if (category) params.set('category', category)
  if (sub) params.set('sub', sub)
  if (q) params.set('q', q)
  if (sort !== 'default') params.set('sort', sort)
  if (page > 1) params.set('page', String(page))
  const url = !q && sort === 'default' && page === 1 ? null : `/api/shop/products?${params}`

  const [loaded, setLoaded] = useState<{ url: string; data: ShopProductPage | null } | null>(null)

  if (!url && loaded) setLoaded(null) // 기본 화면으로 돌아오면 이전 검색 결과를 버린다

  useEffect(() => {
    if (!url) return
    const ctrl = new AbortController()
    // 검색어 입력 중에는 글자마다 요청하지 않도록 잠깐 기다린다.
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(url, { signal: ctrl.signal })
        if (!res.ok) throw new Error(String(res.status))
        const data: ShopProductPage = await res.json()
        setLoaded({ url, data })
      } catch {
        if (!ctrl.signal.aborted) setLoaded({ url, data: null })
      }
    }, q ? SEARCH_DELAY_MS : 0)
    return () => { clearTimeout(timer); ctrl.abort() }
  }, [url, q])

  // 새 결과가 도착하기 전까지는 직전에 보던 상품을 그대로 보여준다.
  const failed = !!url && loaded?.url === url && !loaded.data
  const result: ShopProductPage = (url && loaded?.data) || { items: firstPage, total }

  const totalPages = Math.max(1, Math.ceil(result.total / SHOP_PAGE_SIZE))
  const currentPage = Math.min(page, totalPages)

  return (
    <div className="rounded-[4px] border border-brand-line bg-white p-[20px_18px] md:p-[26px_24px]">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <input
          type="text"
          value={query}
          maxLength={SHOP_QUERY_MAX}
          onChange={(e) => handleQueryChange(e.target.value)}
          placeholder="상품명으로 검색해보세요"
          className="w-full rounded-[4px] border border-[#EADFD8] bg-white px-4 py-2.5 text-sm text-[#3A322C] outline-none focus:border-[#E5421F] sm:flex-1"
        />
        <div className="flex shrink-0 gap-1.5">
          {SORT_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => handleSortChange(opt.value)}
              className={`rounded-[4px] px-3 py-2 text-xs font-semibold whitespace-nowrap transition-colors sm:text-sm ${
                sort === opt.value
                  ? 'bg-[#E5421F] text-white'
                  : 'border border-[#EADFD8] text-[#6B605A] hover:border-[#E5421F] hover:text-[#E5421F]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4">
        {total === 0 ? (
          <div className="py-14 text-center text-sm text-[#6B605A]">등록된 상품이 없습니다.</div>
        ) : failed ? (
          <div className="py-14 text-center text-sm text-[#6B605A]">상품을 불러오지 못했습니다. 잠시 후 다시 시도해주세요.</div>
        ) : result.total === 0 ? (
          <div className="py-14 text-center text-sm text-[#6B605A]">검색 결과가 없습니다.</div>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {result.items.map((p) => (
                <AffiliateProductLink
                  key={p.id}
                  productId={p.id}
                  href={p.link_url}
                  className="flex flex-col overflow-hidden rounded-[4px] border border-[#EADFD8] transition-shadow hover:shadow-[0_6px_16px_rgba(35,28,23,0.08)]"
                >
                  <div className="relative aspect-square w-full bg-[#FFF1EA]">
                    <ImageThumbnail src={p.image_url} alt={p.title} className="h-full w-full object-cover" />
                    {(p.is_rocket === true || p.is_free_shipping === true) && (
                      <div className="absolute top-2 left-2 flex gap-1">
                        {p.is_rocket === true && (
                          <span className="rounded-[4px] bg-[#C23A18] px-[7px] py-[3px] text-[10px] font-medium text-white">
                            로켓배송
                          </span>
                        )}
                        {p.is_free_shipping === true && (
                          <span className="rounded-[4px] bg-[#639922] px-[7px] py-[3px] text-[10px] font-medium text-white">
                            무료배송
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                  <div className="flex flex-1 flex-col gap-1 p-3">
                    <p className="line-clamp-2 text-sm font-medium text-[#3A322C]">{p.title}</p>
                    {p.price_text && (
                      <p className="mt-auto text-sm font-bold text-brand-primary-hover">{p.price_text}</p>
                    )}
                    <div className="mt-2 rounded-[4px] bg-brand-primary py-1.5 text-center text-xs font-semibold text-white">
                      구매하러 가기
                    </div>
                  </div>
                </AffiliateProductLink>
              ))}
            </div>

            {totalPages > 1 && (
              <div className="mt-5 flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => setPage((v) => Math.max(1, v - 1))}
                  disabled={currentPage <= 1}
                  className="rounded-[4px] border border-[#EADFD8] px-3 py-1.5 text-sm font-semibold text-[#6B605A] transition-colors hover:border-[#E5421F] hover:text-[#E5421F] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  이전
                </button>
                <span className="text-sm text-[#6B605A]">{currentPage} / {totalPages}</span>
                <button
                  type="button"
                  onClick={() => setPage((v) => Math.min(totalPages, v + 1))}
                  disabled={currentPage >= totalPages}
                  className="rounded-[4px] border border-[#EADFD8] px-3 py-1.5 text-sm font-semibold text-[#6B605A] transition-colors hover:border-[#E5421F] hover:text-[#E5421F] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  다음
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {/* 쿠팡파트너스 필수 고지 */}
      <p className="mt-3 text-xs text-gray-400">
        이 페이지는 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.
      </p>
    </div>
  )
}
