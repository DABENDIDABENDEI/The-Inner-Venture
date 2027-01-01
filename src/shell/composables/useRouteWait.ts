// 換頁要等檔案下載時，過一下還沒好就顯示上方的進度條，不然看起來像沒點到。
import { onScopeDispose, ref, type Ref } from 'vue'
import { useRouter } from 'vue-router'

const SHOW_AFTER = 250
export function useRouteWait(): Ref<boolean> {
  const router = useRouter()
  const waiting = ref(false)
  let timer = 0
  const stop = (): void => {
    window.clearTimeout(timer)
    waiting.value = false
  }
  const offs = [
    router.beforeEach(() => {
      stop()
      timer = window.setTimeout(() => { waiting.value = true }, SHOW_AFTER)
    }),
    router.afterEach(stop),
    router.onError(stop),
  ]
  onScopeDispose(() => { stop(); offs.forEach((off) => off()) })
  return waiting
}
