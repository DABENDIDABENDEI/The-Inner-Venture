// 桌面出現以後，趁空檔把各個 App 的畫面先載好，第一次點開就不用等。一次一個，不搶正在操作的畫面；開了省流量就不做，連續失敗兩次就停。
import { watch, type Ref } from 'vue'
import { useRouter } from 'vue-router'
import { installed, isUsable } from '@/core/feature'

const START_AFTER = 1500
type Load = () => Promise<unknown>
const idle = () => new Promise<void>((done) => {
  if (typeof requestIdleCallback === 'function') requestIdleCallback(() => done(), { timeout: 2000 })
  else setTimeout(done, 100)
})

export async function warm(loads: Iterable<Load>): Promise<void> {
  let failed = 0
  for (const load of loads) {
    await idle()
    try {
      await load()
      failed = 0
    } catch { if (++failed > 1) return }
  }
}

export function useWarmScreens(ready: Ref<boolean>): void {
  const router = useRouter()
  const stop = watch(ready, (on) => {
    if (!on) return
    if ((navigator as { connection?: { saveData?: boolean } }).connection?.saveData) return
    window.setTimeout(() => {
      const apps = installed.value.filter((f) => isUsable(f.id))
      const pages = router.getRoutes().filter((r) => r.name !== 'gallery').map((r) => r.components?.default)
      const lazy = pages.filter((c): c is Load => typeof c === 'function')
      // 先載每個 App 的第一頁，再載裡面的頁。
      void warm(new Set([...apps.flatMap((f) => f.screens?.home ?? []), ...lazy, ...apps.flatMap((f) => Object.values(f.screens ?? {}))]))
      stop()
    }, START_AFTER)
  }, { immediate: true })
}
