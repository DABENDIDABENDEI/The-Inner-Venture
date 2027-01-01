// 載入畫面失敗時怎麼恢復。
// 網站更新以後，還開著的舊頁面要的檔案已經不在了；這時重新整理到使用者要去的那一頁就好。
// 網路斷了一下的話，過一會兒再試；還是不行才顯示「重試」。
import { ref } from 'vue'
import type { Router } from 'vue-router'
import { hasUpdate } from '../help/version'

/** 已經知道網站有新版，舊的檔案抓不到了。下一次換頁就順便重新整理。 */
export const outdated = ref(false)
const MARK = 'baby:reloaded'
let heading = ''
/** 剛重新整理過還是失敗，就不要一直重新整理。 */
const GAP = 30_000

export function reloadOnce(now = Date.now()): boolean {
  if (now - Number(sessionStorage.getItem(MARK) ?? 0) < GAP) return false
  sessionStorage.setItem(MARK, String(now))
  // 設定這類頁面載好才會換網址，先換過去，重新整理後才會停在要去的那一頁。
  if (heading && location.hash !== `#${heading}`) location.hash = `#${heading}`
  location.reload()
  return true
}

/** 使用者按「重試」。連不到網站時不重新整理，不然整個畫面都會不見。 */
export async function tryAgain(): Promise<boolean> {
  if (await hasUpdate() === undefined) return false
  location.reload()
  return true
}

const WAITS = [600, 2000]
const wait = (ms: number): Promise<void> => new Promise((done) => { setTimeout(done, ms) })

/** 抓一個檔案，失敗就等一下再抓；有新版時直接重新整理（這時不會再回來）。 */
export async function persist<T>(load: () => Promise<T>, waits = WAITS): Promise<T> {
  for (const ms of waits) {
    try { return await load() } catch (err) {
      if (await hasUpdate() && reloadOnce()) return new Promise<T>(() => undefined)
      console.warn('[router] load failed, retrying', err)
      await wait(ms)
    }
  }
  return load()
}

/** 功能自己在用到時才載的檔案（資料、抽屜、字型）失敗時會發這個事件。這時不打斷使用者，記下來等換頁。 */
export function watchLoads(router: Router, onFail: () => void): void {
  router.beforeEach((to) => { heading = to.fullPath })
  router.onError(() => { void hasUpdate().then((now) => { if (now === undefined || !reloadOnce()) onFail() }) })
  window.addEventListener('vite:preloadError', () => { void hasUpdate().then((now) => { if (now) outdated.value = true }) })
  router.afterEach((to, from) => { if (outdated.value && from.name && to.fullPath !== from.fullPath) reloadOnce() })
}
