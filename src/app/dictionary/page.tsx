import type { Metadata } from 'next'
import { createAdminClient } from '@/lib/supabase/admin'
import SiteFooter from '@/components/SiteFooter'
import DictionaryFilterList from './_components/DictionaryFilterList'

export const metadata: Metadata = {
  title: '꿈해몽 사전',
  description: '자주 검색되는 꿈 키워드를 한국 전통·동양·서양 심리학 관점으로 풀이한 해몽 사전. 궁금한 꿈을 검색해보세요.',
  openGraph: {
    title: '꿈해몽 사전 | 길몽상점',
    description: '자주 검색되는 꿈 키워드를 한국 전통·동양·서양 심리학 관점으로 풀이한 해몽 사전.',
  },
}

export const revalidate = 86400

export default async function DictionaryPage() {
  const admin = createAdminClient()
  const { data: entries, error } = await admin
    .from('dictionary_entries')
    .select('slug, keyword, summary, tags')
    .eq('is_published', true)
    .order('keyword', { ascending: true })

  if (error) throw new Error(`사전 목록 조회 실패: ${error.message}`)

  return (
    <div className="flex min-h-screen flex-col">

      <main className="flex-1 px-4 py-6 md:px-6 md:py-10" style={{ backgroundColor: '#EADFD8' }}>
        <div className="mx-auto flex max-w-[680px] flex-col gap-[14px]">
          <div className="text-center">
            <h1 className="mb-2 text-2xl font-medium text-[#231C17] md:text-3xl">꿈해몽 사전</h1>
            <p className="text-sm text-[#6B605A]">
              자주 검색되는 꿈 키워드를 한국 전통·동양·서양 심리학 관점으로 풀이했습니다.
            </p>
          </div>

          <DictionaryFilterList entries={entries ?? []} />
        </div>
      </main>

      <SiteFooter />
    </div>
  )
}
