'use client'

import { useEffect } from 'react'

// 사전 글은 캐시된 페이지라 서버 렌더링 때 조회수를 셀 수 없다.
// 대신 실제로 화면이 열렸을 때 조회수 + 추천상품 노출수를 작은 요청 1건으로 함께 보낸다.
export default function DictionaryViewBeacon({ slug, productIds }: { slug: string; productIds: string[] }) {
  const ids = productIds.join(',')
  useEffect(() => {
    const body = JSON.stringify({ slug, productIds: ids ? ids.split(',') : [] })
    if (navigator.sendBeacon?.('/api/track/view', body)) return
    fetch('/api/track/view', { method: 'POST', body, keepalive: true }).catch(() => {})
  }, [slug, ids])
  return null
}
