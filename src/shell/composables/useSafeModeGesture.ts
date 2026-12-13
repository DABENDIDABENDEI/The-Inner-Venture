// 安全模式的入口：CSS 寫壞看不到按鈕時，長按螢幕左下角 3 秒，切換「暫時停用所有自訂 CSS」。
import { onBeforeUnmount, onMounted } from 'vue'
import { safeMode } from '../customize/store'

const ZONE = 56
const HOLD = 3000

export function useSafeModeGesture(onToggle: (on: boolean) => void) {
  let timer: ReturnType<typeof setTimeout> | undefined
  const stop = (): void => { clearTimeout(timer); timer = undefined }
  function down(e: PointerEvent): void {
    const frame = document.querySelector('[data-part="phone"]')?.getBoundingClientRect()
    if (!frame) return
    if (e.clientX - frame.left > ZONE || frame.bottom - e.clientY > ZONE) return
    stop()
    timer = setTimeout(() => {
      safeMode.value = !safeMode.value
      onToggle(safeMode.value)
    }, HOLD)
  }
  onMounted(() => {
    window.addEventListener('pointerdown', down, true)
    window.addEventListener('pointerup', stop, true)
    window.addEventListener('pointercancel', stop, true)
  })
  onBeforeUnmount(() => {
    window.removeEventListener('pointerdown', down, true)
    window.removeEventListener('pointerup', stop, true)
    window.removeEventListener('pointercancel', stop, true)
  })
}
