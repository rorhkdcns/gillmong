import { createServerClient } from '@supabase/ssr'
import { NextRequest, NextResponse } from 'next/server'

// 역할은 "로그인 세션 갱신" 하나뿐이다. 권한 검증은 각 페이지·API·서버 액션이
// 직접 getUser()/requireAdmin()으로 하므로 여기서 건너뛰어도 보안에는 영향이 없다.
export async function proxy(request: NextRequest) {
  // 로그인 쿠키가 없는 방문자·검색봇은 갱신할 세션이 없으므로 Supabase를 호출하지 않는다.
  const hasSession = request.cookies.getAll().some(({ name }) => name.startsWith('sb-') && name.includes('-auth-token'))
  if (!hasSession) return NextResponse.next()

  let supabaseResponse = NextResponse.next({ request })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          )
          supabaseResponse = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  await supabase.auth.getUser()

  return supabaseResponse
}

// 서버에서 로그인 쿠키를 읽는 경로에서만 실행한다.
// 메인·사전·굿즈샵·운세 같은 공개 페이지는 서버에서 로그인 정보를 쓰지 않고, 그 화면에서의
// 세션 갱신은 브라우저의 Supabase 클라이언트가 직접 한다.
// ★ 서버에서 로그인 정보를 읽는 페이지/API를 새로 만들면 여기에 경로를 추가할 것.
export const config = {
  matcher: [
    '/admin/:path*',
    '/mypage/:path*',
    '/saved/:path*',
    '/dream/:path*',
    '/charge/:path*',
    '/purchase/:path*',
    '/inquiry/:path*',
    '/auth/:path*',
    '/api/admin/:path*',
    '/api/analyze-dream',
    '/api/dream-remaining',
    '/api/orders/:path*',
    '/api/payment/:path*',
  ],
}
