import { createAdminClient } from '@/lib/supabase/admin'

const SLUG = /^[a-z0-9-]{1,120}$/i
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i

// 사전 글 조회수 + 추천상품 노출수 집계 (DictionaryViewBeacon이 호출). 응답 본문은 보내지 않는다.
export async function POST(req: Request) {
  try {
    const b = JSON.parse((await req.text()).slice(0, 1000))
    const ids = Array.isArray(b.productIds)
      ? b.productIds.filter((v: unknown): v is string => typeof v === 'string' && UUID.test(v)).slice(0, 4)
      : []
    const admin = createAdminClient()
    await Promise.all([
      typeof b.slug === 'string' && SLUG.test(b.slug)
        ? admin.rpc('increment_dictionary_view', { entry_slug: b.slug })
        : null,
      ids.length > 0 ? admin.rpc('increment_affiliate_impressions', { ids }) : null,
    ])
  } catch {
    // 집계 실패가 사이트 동작에 영향을 주면 안 되므로 조용히 무시
  }
  return new Response(null, { status: 204 })
}
