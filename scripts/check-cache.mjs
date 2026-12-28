// 배포한 사이트의 페이지별 캐시 여부와 전송 크기를 확인한다.
// 사용법: node scripts/check-cache.mjs            (운영 사이트)
//         node scripts/check-cache.mjs 미리보기주소
const base = (process.argv[2] ?? 'https://www.gillmong.com').replace(/\/$/, '')

const xml = await (await fetch(`${base}/sitemap.xml`)).text()
const urls = [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => new URL(m[1]).pathname)
const article = urls.find((u) => /^\/dictionary\/[^/]+-dream/.test(u))
const paths = ['/', '/dictionary', '/dictionary/animals', article, '/shop', '/category/all', '/fortune', '/notice', '/sitemap.xml'].filter(Boolean)

let bad = 0
for (const path of paths) {
  await (await fetch(base + path)).arrayBuffer() // 첫 방문: 캐시를 만든다
  await new Promise((r) => setTimeout(r, 500))
  const res = await fetch(base + path)
  const kb = ((await res.arrayBuffer()).byteLength / 1024).toFixed(0)
  const cache = res.headers.get('x-vercel-cache') ?? res.headers.get('x-nextjs-cache') ?? '없음'
  const ok = res.status === 200 && ['HIT', 'STALE', 'PRERENDER'].includes(cache)
  if (!ok) bad++
  console.log(`${ok ? '정상' : '확인필요'}  ${String(res.status).padEnd(4)} 캐시=${cache.padEnd(10)} ${kb.padStart(5)}KB(압축 전)  ${path}`)
}
console.log(bad === 0 ? '\n모든 페이지가 캐시되고 있습니다.' : `\n${bad}개 페이지가 캐시되지 않습니다.`)
