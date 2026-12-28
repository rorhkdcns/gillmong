'use client'

import { useState } from 'react'
import Link from '@/components/IntentLink'
import SiteFooter from '@/components/SiteFooter'
import DreamCard from '@/components/DreamCard'

export interface DreamCard {
  id: number
  title: string
  body: string
  grade: string
  price: number
  is_sold: boolean
  nickname?: string
}

interface CategoryOption {
  slug: string
  name: string
}

interface Props {
  title: string
  description: string
  activePath: string
  cards: DreamCard[]
  otherCategories: CategoryOption[]
}

export default function CategoryPage({ title, description, activePath, cards, otherCategories }: Props) {
  const [sort, setSort] = useState<'latest' | 'price' | 'grade'>('latest')
  const [visibleCount, setVisibleCount] = useState(6)

  const sorted = [...cards].sort((a, b) => {
    if (sort === 'price') return b.price - a.price
    if (sort === 'grade') return a.grade.localeCompare(b.grade)
    return b.id - a.id
  })

  const visible = sorted.slice(0, visibleCount)
  const hasMore = visibleCount < sorted.length

  return (
    <div className="flex min-h-screen flex-col bg-brand-page">

      {/* ───── 히어로 ───── */}
      <section className="bg-white px-6 pb-6 pt-14 text-center">
        <h1 className="mb-3 text-4xl text-brand-ink">{title}</h1>
        <p className="mb-6 text-base text-brand-ink-soft">{description}</p>
        <div className="mx-auto max-w-6xl border-b border-brand-line" />
      </section>

      {/* ───── 필터/정렬 바 ───── */}
      <div className="border-b border-brand-line bg-white px-6 py-4">
        <div className="mx-auto flex max-w-6xl items-center justify-between">
          <p className="text-sm text-brand-ink-soft">
            총 <span className="font-semibold text-brand-ink">{cards.length}개</span>의 꿈
          </p>
          <div className="flex gap-2">
            {(['latest', 'price', 'grade'] as const).map((key) => {
              const label = key === 'latest' ? '최신순' : key === 'price' ? '가격순' : '등급순'
              return (
                <button
                  key={key}
                  onClick={() => setSort(key)}
                  className={`rounded-[3px] px-4 py-1.5 text-sm font-medium transition-colors ${
                    sort === key
                      ? 'bg-brand-ink text-white'
                      : 'border border-brand-line text-brand-ink-soft hover:border-brand-primary hover:text-brand-primary-hover'
                  }`}
                >
                  {label}
                </button>
              )
            })}
          </div>
        </div>
      </div>

      {/* ───── 카드 그리드 ───── */}
      <section className="flex-1 px-4 py-8 md:px-6 md:py-12">
        <div className="mx-auto max-w-6xl">
          <div className="grid grid-cols-2 gap-3 md:gap-6 md:grid-cols-3">
            {visible.map((card) => (
              <DreamCard key={card.id} {...card} />
            ))}
          </div>

          {/* 더보기 버튼 */}
          <div className="mt-12 text-center">
            <button
              onClick={() => hasMore && setVisibleCount((v) => v + 6)}
              disabled={!hasMore}
              className={`rounded-[3px] px-10 py-3 text-base font-semibold transition-all ${
                hasMore
                  ? 'bg-brand-primary text-white hover:bg-brand-primary-hover'
                  : 'cursor-not-allowed border border-gray-300 text-gray-400'
              }`}
            >
              {hasMore ? '꿈 이야기 더 보기' : '마지막 꿈입니다'}
            </button>
          </div>
        </div>

        {/* 다른 카테고리 둘러보기 */}
        {otherCategories.length > 0 && (
          <div className="mx-auto mt-14 max-w-6xl border-t border-brand-line pt-8">
            <h2 className="mb-3 text-sm font-bold text-brand-muted">다른 카테고리 둘러보기</h2>
            <div className="flex flex-wrap gap-2">
              {otherCategories.map((c) => (
                <Link
                  key={c.slug}
                  href={`/category/${c.slug}`}
                  className="rounded-[3px] border border-brand-line bg-white px-4 py-2 text-sm font-medium text-brand-ink-soft transition-colors hover:border-brand-primary hover:text-brand-primary-hover"
                >
                  {c.name}
                </Link>
              ))}
              <Link
                href="/category/all"
                className="rounded-[3px] border border-brand-line bg-white px-4 py-2 text-sm font-medium text-brand-ink-soft transition-colors hover:border-brand-primary hover:text-brand-primary-hover"
              >
                전체 보기
              </Link>
            </div>
          </div>
        )}
      </section>

      <SiteFooter />

    </div>
  )
}
