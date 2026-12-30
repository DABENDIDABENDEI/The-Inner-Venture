// 記下畫面出的錯（最近幾次），給「自檢」看。只記錯誤訊息和在哪一頁。
import { ref, type App } from 'vue'
import { hideKey } from '@/core/ai'
import { readSetting, writeSetting } from '@/core/storage'

export interface PageError { at: number; text: string; page: string }
const KEY = 'app.errors'
const KEEP = 10
const DAY = 86_400_000
/** 瀏覽器自己的提醒和使用者按了停止，不算錯。 */
const HARMLESS = /ResizeObserver loop|AbortError|aborted/i
export const pageErrors = ref<PageError[]>(readSetting<PageError[]>(KEY, []))
export const recentErrors = (now = Date.now()): PageError[] => pageErrors.value.filter((e) => now - e.at < DAY)

export function noteError(err: unknown): void {
  const text = hideKey(err instanceof Error ? `${err.name}: ${err.message}` : String(err)).slice(0, 160)
  if (HARMLESS.test(text)) return
  const last = pageErrors.value.at(-1)
  // 同一個錯連著一直出，只留一次。
  if (last?.text === text && Date.now() - last.at < 5000) return
  pageErrors.value = [...pageErrors.value, { at: Date.now(), text, page: location.hash.replace(/^#|\?.*$/g, '') || '/' }].slice(-KEEP)
  writeSetting(KEY, pageErrors.value)
}

export function watchErrors(app: App): App {
  window.addEventListener('error', (e) => { noteError(e.error ?? e.message) })
  window.addEventListener('unhandledrejection', (e) => { noteError(e.reason) })
  app.config.errorHandler = (err) => {
    noteError(err)
    console.error(err)
  }
  return app
}
