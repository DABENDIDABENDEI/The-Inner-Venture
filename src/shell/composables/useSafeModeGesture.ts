import { onBeforeUnmount, onMounted } from 'vue'
import { safeMode } from '../customize/store'
import { useLongPress } from './useLongPress'

export function inSafeCorner(e: PointerEvent) {
  const frame = document.querySelector('[data-part="phone"]')?.getBoundingClientRect()
  return frame && e.clientX >= frame.left && e.clientX <= frame.left + 56 &&
    e.clientY <= frame.bottom && e.clientY >= frame.bottom - 56
}

export function useSafeModeGesture(onToggle: (on: boolean) => void) {
  const press = useLongPress(() => {
    safeMode.value = !safeMode.value
    onToggle(safeMode.value)
  }, 3000)
  function down(e: PointerEvent) {
    if (inSafeCorner(e)) press.onPointerdown(e)
  }
  const controller = new AbortController()
  onMounted(() => {
    const options = { capture: true, signal: controller.signal }
    window.addEventListener('pointerdown', down, options)
    window.addEventListener('click', press.onClickCapture, options)
    window.addEventListener('contextmenu', press.onContextmenu, options)
  })
  onBeforeUnmount(() => controller.abort())
}
