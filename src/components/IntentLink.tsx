'use client'

import Link from 'next/link'
import { useState, type ComponentProps } from 'react'

// next/link와 똑같이 쓰되, 화면에 보이기만 해도 미리 받아오는 기본 동작을 끄고
// 마우스를 올리거나 손가락을 댄 순간(=누를 의도가 보일 때)에만 미리 받아온다.
// 헤더·푸터·긴 목록의 링크가 페이지를 열 때마다 수십~수백 건씩 요청되던 것을 막기 위함.
export default function IntentLink({ onMouseEnter, onTouchStart, onFocus, ...props }: Omit<ComponentProps<typeof Link>, 'prefetch'>) {
  const [intent, setIntent] = useState(false)
  return (
    <Link
      {...props}
      prefetch={intent ? null : false}
      onMouseEnter={(e) => { setIntent(true); onMouseEnter?.(e) }}
      onTouchStart={(e) => { setIntent(true); onTouchStart?.(e) }}
      onFocus={(e) => { setIntent(true); onFocus?.(e) }}
    />
  )
}
