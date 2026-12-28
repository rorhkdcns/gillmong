import Link from '@/components/IntentLink'
import { notFound } from 'next/navigation'
import { createAdminClient } from '@/lib/supabase/admin'
import SiteFooter from '@/components/SiteFooter'

export const revalidate = 86400

// 빈 배열 = 빌드 때는 만들지 않고, 첫 방문 때 1번 만들어 캐시한다. 이 함수가 없으면
// revalidate를 적어놔도 캐시되지 않고 요청마다 서버에서 새로 만들어진다.
export function generateStaticParams() {
  return []
}

function formatDate(iso: string) {
  const d = new Date(iso)
  return `${d.getFullYear()}.${String(d.getMonth()+1).padStart(2,'0')}.${String(d.getDate()).padStart(2,'0')}`
}

export default async function NoticeDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  if (!/^\d{1,15}$/.test(id)) notFound()
  const admin = createAdminClient()
  const { data: notice, error } = await admin
    .from('notices')
    .select('id, title, content, is_pinned, created_at')
    .eq('id', id)
    .maybeSingle()

  if (error) throw new Error(`공지 조회 실패: ${error.message}`)
  if (!notice) notFound()

  return (
    <div className="flex min-h-screen flex-col bg-[#FAF6F2]">
      <main className="flex-1 px-6 py-12">
        <div className="mx-auto max-w-3xl">
          <div className="mb-4">
            <Link href="/notice" className="text-sm text-gray-400 hover:text-[#231C17]">← 공지사항 목록</Link>
          </div>
          <article className="rounded-2xl border border-gray-200 bg-white p-8">
            <div className="mb-6 border-b border-gray-100 pb-6">
              {notice.is_pinned && (
                <span className="mb-2 inline-block rounded bg-[#231C17] px-2 py-0.5 text-xs font-bold text-white">공지</span>
              )}
              <h1 className="text-2xl font-extrabold text-[#231C17]">{notice.title}</h1>
              <p className="mt-2 text-sm text-gray-400">{formatDate(notice.created_at)}</p>
            </div>
            <div className="prose max-w-none text-sm leading-relaxed text-[#3A322C] whitespace-pre-line">
              {notice.content}
            </div>
          </article>
        </div>
      </main>
      <SiteFooter />
    </div>
  )
}
