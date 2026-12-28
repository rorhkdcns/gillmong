import { notFound } from 'next/navigation'
import { createAdminClient } from '@/lib/supabase/admin'
import { getActiveCategories } from '@/lib/categories'
import CategoryPage from '../_components/CategoryPage'

export const revalidate = 3600 // 꿈 등록·판매 시에는 revalidateDreamPages()가 즉시 갱신

// 빈 배열 = 빌드 때는 만들지 않고, 첫 방문 때 1번 만들어 캐시한다. 이 함수가 없으면
// revalidate를 적어놔도 캐시되지 않고 요청마다 서버에서 새로 만들어진다.
export function generateStaticParams() {
  return []
}

export default async function CategorySlugPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const categories = await getActiveCategories()
  const category = categories.find((c) => c.slug === slug)
  if (!category) notFound()

  const admin = createAdminClient()

  const { data: dreams, error } = await admin
    .from('dreams')
    .select('id, title, summary, grade, price, is_sold, user_id')
    .eq('category_id', category.id)
    .order('created_at', { ascending: false })

  if (error) throw new Error(`꿈 목록 조회 실패: ${error.message}`)

  const userIds = [...new Set((dreams ?? []).map((d) => d.user_id).filter(Boolean))]
  const { data: profiles } = userIds.length
    ? await admin.from('profiles').select('id, nickname').in('id', userIds)
    : { data: [] }
  const nickMap: Record<string, string> = {}
  for (const p of profiles ?? []) nickMap[p.id] = p.nickname

  const cards = (dreams ?? []).map((d) => ({
    id: d.id,
    title: d.title,
    body: d.summary,
    grade: d.grade,
    price: d.price,
    is_sold: d.is_sold,
    nickname: nickMap[d.user_id],
  }))

  const otherCategories = categories
    .filter((c) => c.slug !== slug)
    .map((c) => ({ slug: c.slug, name: c.name }))

  return (
    <CategoryPage
      title={category.name}
      description={category.description ?? `${category.name}에 관한 꿈들을 탐색해보세요`}
      activePath={`/category/${slug}`}
      cards={cards}
      otherCategories={otherCategories}
    />
  )
}
