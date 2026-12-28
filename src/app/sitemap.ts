import { MetadataRoute } from 'next'
import { createAdminClient } from '@/lib/supabase/admin'
import { fetchAllRows } from '@/lib/fetchAll'
import { getActiveCategories } from '@/lib/categories'
import { getVisibleSubcategories } from '@/lib/dictionary'

const SITE_URL = 'https://www.gillmong.com'

// 사전 글·꿈·공지가 바뀌면 lib/revalidate.ts가 즉시 갱신하므로 주기는 길게 둔다.
export const revalidate = 86400

type Entry = MetadataRoute.Sitemap[number]

/** 날짜 중 가장 최근 값. 없으면 undefined(= lastmod를 적지 않음). */
function latest(dates: (string | null | undefined)[]): Date | undefined {
  const times = dates.filter((d): d is string => !!d).map((d) => new Date(d).getTime())
  return times.length > 0 ? new Date(Math.max(...times)) : undefined
}

// lastModified에는 실제 수정일만 넣는다. 매번 현재 시각을 넣으면 "항상 방금 바뀜"이 되어
// 검색봇이 바뀌지 않은 페이지까지 다시 긁어가고, 결국 lastmod 자체를 믿지 않게 된다.
function page(path: string, priority: number, changeFrequency: Entry['changeFrequency'], lastModified?: Date): Entry {
  return { url: `${SITE_URL}${path}`, ...(lastModified ? { lastModified } : {}), changeFrequency, priority }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const admin = createAdminClient()

  const [entryResult, dreamResult, noticeResult, categories, visibleSubcategories] = await Promise.all([
    fetchAllRows<{ slug: string; category_slug: string | null; subcategory_slug: string | null; updated_at: string | null }>((from, to) =>
      admin
        .from('dictionary_entries')
        .select('slug, category_slug, subcategory_slug, updated_at')
        .eq('is_published', true)
        .order('id', { ascending: true })
        .range(from, to)
    ),
    admin
      .from('dreams')
      .select('id, category_id, created_at')
      .eq('is_adult', false)
      .order('created_at', { ascending: false })
      .limit(500),
    admin.from('notices').select('id, created_at, updated_at').order('id', { ascending: true }),
    getActiveCategories(),
    getVisibleSubcategories(),
  ])
  // 조회 실패로 URL이 빠진 사이트맵이 캐시되면 안 되므로 예외로 올려 직전 사이트맵을 유지한다.
  const failed = entryResult.error ?? dreamResult.error?.message ?? noticeResult.error?.message
  if (failed) throw new Error(`sitemap 조회 실패: ${failed}`)

  const entries = entryResult.data
  const dreams = dreamResult.data ?? []
  const notices = noticeResult.data ?? []
  const noticeDate = (n: { created_at: string; updated_at: string | null }) => n.updated_at ?? n.created_at
  const dreamsLatest = latest(dreams.map((d) => d.created_at))

  const pages: MetadataRoute.Sitemap = [
    page('', 1, 'daily', dreamsLatest),
    page('/dictionary', 0.9, 'weekly', latest(entries.map((e) => e.updated_at))),
    page('/category/all', 0.7, 'daily', dreamsLatest),
    page('/fortune', 0.7, 'daily'),
    page('/shop', 0.6, 'weekly'),
    page('/guide', 0.8, 'monthly'),
    page('/usage-guide', 0.6, 'monthly'),
    page('/notice', 0.8, 'weekly', latest(notices.map(noticeDate))),
    page('/faq', 0.8, 'monthly'),
    ...categories.map((c) =>
      page(`/dictionary/${c.slug}`, 0.8, 'weekly', latest(entries.filter((e) => e.category_slug === c.slug).map((e) => e.updated_at)))),
    ...visibleSubcategories.map((s) =>
      page(`/dictionary/${s.parent_slug}/${s.slug}`, 0.7, 'weekly', latest(entries.filter((e) => e.subcategory_slug === s.slug).map((e) => e.updated_at)))),
    ...entries.map((e) => page(`/dictionary/${e.slug}`, 0.9, 'monthly', latest([e.updated_at]))),
    ...dreams.map((d) => page(`/dream/${d.id}`, 0.6, 'monthly', latest([d.created_at]))),
    ...categories.map((c) =>
      page(`/category/${c.slug}`, 0.7, 'daily', latest(dreams.filter((d) => d.category_id === c.id).map((d) => d.created_at)))),
    ...notices.map((n) => page(`/notice/${n.id}`, 0.4, 'yearly', latest([noticeDate(n)]))),
  ]

  // 같은 주소가 두 번 들어가지 않게 한다(사전 글과 대분류의 슬러그가 겹치는 경우 등).
  return [...new Map(pages.map((p) => [p.url, p])).values()]
}
