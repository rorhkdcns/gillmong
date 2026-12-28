import { revalidatePath, revalidateTag } from 'next/cache'

// 공개 페이지는 오래 캐시하고(전송량·CPU 절감), 데이터가 바뀐 순간 여기 함수로 해당 화면만 갱신한다.
// ★ 공개 화면에 보이는 데이터를 쓰는 코드를 새로 만들면 반드시 맞는 함수를 함께 호출할 것.
// 태그는 { expire: 0 }(즉시 만료)로 지운다. 'max'는 옛 값을 한 번 더 돌려주는데,
// 그 순간 다시 만들어진 페이지가 옛 값을 품은 채 하루 동안 캐시될 수 있기 때문.
function expireTag(tag: string) {
  revalidateTag(tag, { expire: 0 })
}

/** 해몽 사전 글/분류가 바뀌었을 때 */
export function revalidateDictionaryPages() {
  expireTag('dictionary')
  revalidatePath('/dictionary')
  revalidatePath('/dictionary/[category]', 'page')
  revalidatePath('/dictionary/[category]/[sub]', 'page')
  revalidatePath('/sitemap.xml')
}

/** 꿈이 등록·판매·수정·삭제됐을 때 (메인, 꿈 구경, 사전 글의 '관련 거래중인 꿈') */
export function revalidateDreamPages() {
  revalidatePath('/')
  revalidatePath('/category/all')
  revalidatePath('/category/[slug]', 'page')
  revalidatePath('/dictionary/[category]', 'page')
  revalidatePath('/sitemap.xml')
}

/** 꿈 카테고리가 바뀌었을 때 — 헤더 메뉴에도 쓰이므로 전체 레이아웃을 갱신 */
export function revalidateCategoryPages() {
  expireTag('categories')
  revalidatePath('/', 'layout')
}

export function revalidateNoticePages() {
  revalidatePath('/notice')
  revalidatePath('/notice/[id]', 'page')
  revalidatePath('/sitemap.xml')
}

/** 굿즈샵 상품/카테고리가 바뀌었을 때 */
export function revalidateShopPages() {
  expireTag('shop')
  revalidatePath('/shop', 'layout')
}

/** 상품이 내려가거나 수정됐을 때 — 사전 글의 추천상품까지 갱신 */
export function revalidateProductPages() {
  revalidateShopPages()
  revalidatePath('/dictionary/[category]', 'page')
}

export function revalidateFortunePage() {
  revalidatePath('/fortune')
}
