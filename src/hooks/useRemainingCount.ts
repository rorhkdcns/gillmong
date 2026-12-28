'use client'

import { useState, useEffect, useCallback } from 'react'

export function useRemainingCount() {
  const [remaining, setRemaining] = useState<number | null>(null)

  const fetchRemaining = useCallback(async (): Promise<number | null> => {
    try {
      const res = await fetch('/api/dream-remaining', { cache: 'no-store' })
      if (!res.ok) return null
      const data = await res.json()
      const r = typeof data.remaining === 'number' ? data.remaining : null
      setRemaining(r)
      return r
    } catch {
      return null
    }
  }, [])

  // 첫 조회는 로그인이 확인된 뒤 SiteHeader가 호출한다. (비로그인 방문자는 셀 횟수가 없으므로 요청하지 않음)
  useEffect(() => {
    window.addEventListener('dream-analyzed', fetchRemaining)
    return () => window.removeEventListener('dream-analyzed', fetchRemaining)
  }, [fetchRemaining])

  return { remaining, fetchRemaining }
}
