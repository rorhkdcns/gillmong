import { NextRequest, NextResponse } from 'next/server'
import { claimDailyRun, runAutoSettle, runAffiliateHealth, runShopCollect, runDailyFortune } from '@/lib/cronTasks'

// Hobby 요금제는 cron 항목이 하루 1번만 도는 게 안전하므로, 여러 일일 작업을 이 하나의
// 크론에 몰아서 순서대로 실행한다. 하나가 실패해도 나머지는 계속 진행된다.
export const maxDuration = 300

type TaskStatus = { status: 'ok' | 'error' | 'skipped'; ms?: number; result?: unknown; error?: string }

async function runTask(name: string, task: () => Promise<unknown>): Promise<TaskStatus> {
  const startedAt = Date.now()
  try {
    const result = await task()
    if (result && typeof result === 'object' && 'error' in result) {
      console.error(`[DailyTasks] ${name} 실패:`, (result as { error: unknown }).error)
      return { status: 'error', ms: Date.now() - startedAt, result }
    }
    return { status: 'ok', ms: Date.now() - startedAt, result }
  } catch (e) {
    console.error(`[DailyTasks] ${name} 예외:`, e)
    return { status: 'error', ms: Date.now() - startedAt, error: e instanceof Error ? e.message : String(e) }
  }
}

// GET /api/cron/daily-tasks
// Vercel Cron이 하루 1번(KST 00:10) 호출.
// auto-settle → affiliate-health → shop-collect(한국 시간 월요일만) → daily-fortune 순으로 실행.
export async function GET(req: NextRequest) {
  const authHeader = req.headers.get('authorization')
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: '인증 실패' }, { status: 401 })
  }

  const autoSettle = await runTask('autoSettle', runAutoSettle)
  // 쿠팡 API를 쓰는 두 작업은 같은 날 cron이 두 번 불려도 한 번만 실행한다.
  const affiliateHealth: TaskStatus = await claimDailyRun('affiliate-health')
    ? await runTask('affiliateHealth', runAffiliateHealth)
    : { status: 'skipped' }
  const isMondayKst = new Date(Date.now() + 9 * 60 * 60 * 1000).getUTCDay() === 1
  const shopCollect: TaskStatus = isMondayKst && await claimDailyRun('shop-collect')
    ? await runTask('shopCollect', runShopCollect)
    : { status: 'skipped' }
  const dailyFortune = await runTask('dailyFortune', runDailyFortune)

  const summary = { autoSettle, affiliateHealth, shopCollect, dailyFortune }
  // Vercel Logs에서 'DailyTasks'로 검색하면 작업별 결과·소요시간(ms)·처리 건수를 한 줄로 볼 수 있다.
  console.log('[DailyTasks] 완료:', JSON.stringify(summary))

  return NextResponse.json(summary)
}
