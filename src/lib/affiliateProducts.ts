import { createAdminClient } from '@/lib/supabase/admin'

export interface AffiliateProduct {
  id: string
  title: string
  price_text: string | null
  image_url: string | null
  link_url: string
}

const CANDIDATE_POOL_SIZE = 8
const EXPOSURE_COUNT = 4

/** Fisher-Yates로 n개를 무작위 추출. n개 이하면 원본을 그대로 반환. */
function pickRandom<T>(arr: T[], n: number): T[] {
  if (arr.length <= n) return arr
  const copy = [...arr]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy.slice(0, n)
}

/**
 * 사전 글에 노출할 추천상품을 고른다.
 * 페이지가 다시 만들어질 때(하루 1번 또는 상품/글 수정 시)마다 새로 뽑힌다.
 * 후보는 id만 가볍게 읽고, 뽑힌 4개만 상세 정보를 조회한다.
 */
export async function pickAffiliateProducts(tags: string[]): Promise<AffiliateProduct[]> {
  const admin = createAdminClient()
  let candidates: { id: string }[] = []

  if (tags.length > 0) {
    const { data } = await admin
      .from('affiliate_products')
      .select('id')
      .eq('is_active', true)
      .overlaps('tags', tags)
      .order('sort_order', { ascending: true })
      .limit(CANDIDATE_POOL_SIZE)
    candidates = data ?? []
  }

  if (candidates.length === 0) {
    // ★ 태그 매칭 0건일 때의 폴백 — 대부분의 제휴상품이 아직 태그가 비어있어서
    //   사실상 이 경로가 기본값이나 다름없다. CANDIDATE_POOL_SIZE(8)로 제한하면
    //   sort_order 상위 8개(초반에 등록한 특정 카테고리)만 계속 뽑혀서 사전 글
    //   주제와 무관하게 같은 상품군만 반복 노출되므로, 여기서는 활성 상품 전체를
    //   후보로 가져와 무작위 추출 풀을 넓힌다.
    const { data } = await admin
      .from('affiliate_products')
      .select('id')
      .eq('is_active', true)
      .order('sort_order', { ascending: true })
    candidates = data ?? []
  }

  const picked = pickRandom(candidates, EXPOSURE_COUNT).map((c) => c.id)
  if (picked.length === 0) return []

  const { data } = await admin
    .from('affiliate_products')
    .select('id, title, price_text, image_url, link_url')
    .in('id', picked)
  const byId = new Map((data ?? []).map((p) => [p.id as string, p as AffiliateProduct]))
  return picked.flatMap((id) => byId.get(id) ?? [])
}
