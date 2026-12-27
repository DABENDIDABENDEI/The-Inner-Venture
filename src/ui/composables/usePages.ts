// 走過的每一頁。返回一律退回上一頁（從哪裡進來就回到哪裡），並把那一頁離開時的樣子放回去：捲到哪裡、停在哪個分頁。
import { onBeforeUnmount, onMounted, ref, watch, type Ref } from 'vue'
import { useRouter, type Router } from 'vue-router'

interface Page { path: string; kept: Record<string, unknown> }
/** 用瀏覽器歷史裡的位置當編號，所以頂欄返回、滑動返回、系統返回都對得上。 */
const pages = new Map<number, Page>()
let at = -1

const position = (): number => Number(window.history.state?.position ?? 0)
const keptHere = (): Record<string, unknown> => pages.get(position())?.kept ?? {}

/** 外殼建立路由時掛一次。 */
export function trackPages(router: Router): void {
  router.afterEach((to, _, failure) => {
    if (failure) return
    const now = position()
    // 往回走到原本那一頁才留著它的樣子，其他都當成新開的一頁。
    if (now >= at || pages.get(now)?.path !== to.fullPath) pages.set(now, { path: to.fullPath, kept: {} })
    at = now
  })
}

/** 前面還有沒有頁可以退。 */
export const hasPrevious = (): boolean => pages.has(position() - 1) || !!window.history.state?.back

/** 網址裡有沒有提到這些東西（?id=、?with=、/settings/api/:id）。 */
const mentions = (path: string, ids: string[]): boolean => path.split(/[/?&=]/).some((x) => ids.includes(decodeURIComponent(x)))

/**
 * 離開這一頁：退回上一頁。直接打開這一頁、前面沒有東西時才去 fallback。
 * gone 是剛刪掉的東西的 id：和它們有關的頁都跳過，不會退回一個已經不存在的畫面。
 */
export function useBack(fallback: () => string | undefined = () => '/') {
  const router = useRouter()
  return async (...gone: string[]): Promise<void> => {
    const here = position()
    const pathAt = (i: number): string | undefined => pages.get(i)?.path ?? (i === here - 1 ? window.history.state?.back ?? undefined : undefined)
    let to = here - 1
    while (gone.length && mentions(pathAt(to) ?? '', gone)) to -= 1
    if (pathAt(to)) router.go(to - here)
    else await router.replace(fallback() ?? '/')
  }
}

/** 和 ref 一樣，但是從下一頁返回時還在；重新點進來就從頭開始。 */
export function useKept<T>(name: string, initial: T): Ref<T> {
  const kept = keptHere()
  const state = ref(name in kept ? kept[name] : initial) as Ref<T>
  watch(state, (v) => { kept[name] = v }, { flush: 'sync', deep: true })
  return state
}

const GIVE_UP = 1200
/** 返回時捲回離開前的位置。內容要等資料讀好才夠長，所以每一幀看一次，放得下就捲過去；使用者自己開始捲就算了。 */
export function useKeepScroll(el: Ref<HTMLElement | null | undefined>, name = 'scroll'): { returning: boolean } {
  const kept = keptHere()
  const target = Number(kept[name] ?? 0)
  let frame = 0
  const stop = (): void => cancelAnimationFrame(frame)
  onMounted(() => {
    const node = el.value
    if (!target || !node) return
    const until = performance.now() + GIVE_UP
    const step = (): void => {
      const late = performance.now() > until
      if (late || node.scrollHeight - node.clientHeight >= target) { node.scrollTop = target; return }
      frame = requestAnimationFrame(step)
    }
    step()
    for (const type of ['pointerdown', 'wheel', 'touchstart'] as const) node.addEventListener(type, stop, { passive: true, once: true })
  })
  onBeforeUnmount(() => { stop(); kept[name] = el.value?.scrollTop ?? 0 })
  return { returning: target > 0 }
}
