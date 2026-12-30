// 鎖屏的上滑手勢：手指往上拖，畫面跟著走；超過四分之一高度或甩得夠快就解鎖，不然彈回去。
import { ref } from 'vue'

/** 滑超過這麼多才算滑動，不然就是點一下。 */
const SLACK = 10

export function useSwipeUnlock(onUnlock: () => void) {
  const offset = ref(0)
  const dragging = ref(false)
  const leaving = ref(false)
  let held = false
  let startY = 0
  let startT = 0
  let height = 1

  function leave(): void {
    leaving.value = true
    dragging.value = false
    window.setTimeout(() => {
      onUnlock()
      // 鎖屏還在（例如接著要輸入密碼）時，放回原位。
      leaving.value = false
      offset.value = 0
    }, 280)
  }
  function grab(e: PointerEvent): void {
    dragging.value = true
    ;(e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId)
  }
  function down(e: PointerEvent): void {
    if (leaving.value || !e.isPrimary) return
    startY = e.clientY
    startT = performance.now()
    height = (e.currentTarget as HTMLElement).clientHeight || 1
    // 按在按鈕（提示、通知）上時先不抓住指標，不然 click 會跑到整個鎖屏上；真的滑動了才開始跟著走。
    held = true
    if (!(e.target as Element | null)?.closest?.('button')) grab(e)
  }
  function moveTo(e: PointerEvent): void {
    if (held && !dragging.value && startY - e.clientY > SLACK) grab(e)
    if (dragging.value) offset.value = Math.min(0, e.clientY - startY)
  }
  function up(e: PointerEvent): void {
    held = false
    if (!dragging.value) return
    dragging.value = false
    const dy = startY - e.clientY
    const speed = dy / Math.max(1, performance.now() - startT)
    if (dy > height * 0.25 || (dy > 40 && speed > 0.5)) leave()
    else offset.value = 0
  }
  function wheel(e: WheelEvent): void {
    if (e.deltaY > 20 && !leaving.value) leave()
  }
  return { offset, dragging, leaving, leave, down, moveTo, up, wheel }
}
