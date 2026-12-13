import { onBeforeUnmount, onMounted } from 'vue'
import { platform } from '@/core/platform'

export function useLongPress(onLong: (e: PointerEvent) => void, ms = 500) {
  const controller = new AbortController()
  let timer: number | undefined
  let start: PointerEvent | undefined
  let fired = false
  const cancel = () => {
    clearTimeout(timer)
    start = undefined
  }
  function onPointerdown(e: PointerEvent) {
    cancel()
    fired = false
    if (!e.isPrimary || e.button !== 0) return
    start = e
    timer = window.setTimeout(() => {
      fired = true
      platform.vibrate(35)
      onLong(e)
    }, ms)
  }
  function onPointermove(e: PointerEvent) {
    if (start && Math.hypot(e.clientX - start.clientX, e.clientY - start.clientY) > 12) cancel()
  }
  function onClickCapture(e: MouseEvent) {
    if (!fired || !e.detail) return
    fired = false
    e.preventDefault()
    e.stopPropagation()
  }
  function onContextmenu(e: Event) {
    if (start || fired) e.preventDefault()
  }
  onMounted(() => {
    const options = { capture: true, signal: controller.signal }
    window.addEventListener('pointerdown', () => {
      fired = false
      cancel()
    }, options)
    window.addEventListener('pointermove', onPointermove, options)
    window.addEventListener('blur', cancel, { signal: controller.signal })
    for (const event of ['pointerup', 'pointercancel', 'scroll', 'visibilitychange']) {
      window.addEventListener(event, cancel, options)
    }
  })
  onBeforeUnmount(() => {
    controller.abort()
    cancel()
  })
  return { onPointerdown, onClickCapture, onContextmenu }
}
