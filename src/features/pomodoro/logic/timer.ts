// 倒數。放在畫面外面，離開番茄鐘再回來還在走；用結束的時間來算，切到別的 App 或鎖屏也不會變慢。
import { computed, ref } from 'vue'

export type Mode = 'focus' | 'rest'
const mode = ref<Mode>('focus')
const total = ref(0)
const left = ref(0)
/** 走到什麼時候結束；沒有就是暫停。 */
const endsAt = ref<number>()
const running = computed(() => endsAt.value !== undefined)

/** 照現在的時間算還剩多少。 */
function sync(): void {
  if (endsAt.value === undefined) return
  left.value = Math.max(0, Math.ceil((endsAt.value - Date.now()) / 1000))
  if (!left.value) endsAt.value = undefined
}
function pause(): void {
  sync()
  endsAt.value = undefined
}
function reset(seconds = total.value): void {
  endsAt.value = undefined
  total.value = seconds
  left.value = seconds
}
function start(): void {
  if (running.value) return
  if (!left.value) reset()
  endsAt.value = Date.now() + left.value * 1000
}
function begin(next: Mode, seconds: number): void {
  mode.value = next
  reset(seconds)
  start()
}
const toggle = (): void => (running.value ? pause() : start())

export const timer = { mode, total, left, running, sync, start, pause, reset, toggle, begin }
