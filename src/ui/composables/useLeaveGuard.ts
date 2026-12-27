import { onBeforeUnmount, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { hasPrevious } from './usePages'

/**
 * 整頁編輯：有沒存的修改時，頂欄返回、滑動返回、瀏覽器返回都先停下來問。
 * 把 asking 和 discard 接到 UnsavedDialog。存好或刪掉以後要先讓 dirty() 變成 false（例如 useDraft 的 mark）再換頁。
 * 頁面上有連結可以點走時，在提醒裡選「保存」，存好以後呼叫 leave 去本來要去的地方。
 */
export function useLeaveGuard(dirty: () => boolean) {
  const router = useRouter()
  const asking = ref(false)
  let leaving = false
  let position = 0
  let go = (): unknown => router.replace('/')
  const leave = (): unknown => go()
  onMounted(() => { position = Number(window.history.state?.position ?? 0) })
  const stop = router.beforeEach((to, from) => {
    if (leaving || !dirty() || to.fullPath === from.fullPath) return
    // 瀏覽器返回：網址已經先變了，路由會自己退回來。記住要退幾步，選「不保存」時照原樣再走一次。
    const state = window.history.state
    const steps = state?.current === to.fullPath ? Number(state.position) - position : 0
    // 點連結走的，這一頁要留著，返回時才回得來。
    go = () => (steps ? router.go(steps) : hasPrevious() ? router.push(to.fullPath) : router.replace(to.fullPath))
    asking.value = true
    return false
  })
  onBeforeUnmount(stop)
  function discard(): void {
    leaving = true
    go()
  }
  return { asking, discard, leave }
}
