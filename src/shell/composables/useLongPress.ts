// 長按偵測：按住不動 ms 毫秒就觸發；手指移動、放開、捲動都會取消。觸發後吃掉接下來那一次點擊。
import { onBeforeUnmount } from 'vue'
import { platform } from '@/core/platform'

export function useLongPress(ms: number, onLong: (e: PointerEvent) => void) {
  let timer: ReturnType<typeof setTimeout> | undefined
  let start = { x: 0, y: 0 }
  let fired = false

  const cancel = (): void => { clearTimeout(timer); timer = undefined }
  function onPointerdown(e: PointerEvent): void {
    if (e.button !== 0) return
    fired = false
    start = { x: e.clientX, y: e.clientY }
    cancel()
    timer = setTimeout(() => {
      fired = true
      platform.vibrate(12)
      onLong(e)
    }, ms)
  }
  function onPointermove(e: PointerEvent): void {
    if (timer && Math.hypot(e.clientX - start.x, e.clientY - start.y) > 10) cancel()
  }
  function onClickCapture(e: MouseEvent): void {
    if (!fired) return
    fired = false
    e.preventDefault()
    e.stopPropagation()
  }
  function onContextmenu(e: Event): void {
    if (timer || fired) e.preventDefault()
  }
  onBeforeUnmount(cancel)
  return { onPointerdown, onPointermove, onPointerup: cancel, onPointercancel: cancel, onScroll: cancel, onClickCapture, onContextmenu }
}
