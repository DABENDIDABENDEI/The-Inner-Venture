// 倒數。放在畫面外面，離開番茄鐘再回來還在走；用結束的時間來算，切到別的 App、鎖屏或重新開啟也不會變慢。
import { computed, ref } from 'vue'
import { readSetting, writeSetting } from '@/core/storage'

export type Mode = 'focus' | 'rest'
interface Saved { mode: Mode; total: number; left: number; endsAt?: number }
/** 第幾段，換一段就不同；暫停再繼續還是同一段。 */
let part = Date.now()
const KEY = 'pomodoro.timer'
const mode = ref<Mode>('focus')
const total = ref(0)
const left = ref(0)
/** 走到什麼時候結束；沒有就是暫停。 */
const endsAt = ref<number>()
const running = computed(() => endsAt.value !== undefined)
/** 這一段開始過了（暫停的也算）。 */
const begun = computed(() => running.value || left.value < total.value)
let alarm: ReturnType<typeof setTimeout> | undefined
let onEnd: ((mode: Mode, seconds: number, at: number) => void) | undefined

/** 記下現在的樣子，並在結束的時間叫醒自己。 */
function keep(): void {
  clearTimeout(alarm)
  if (endsAt.value !== undefined) alarm = setTimeout(sync, Math.max(0, endsAt.value - Date.now()) + 30)
  writeSetting(KEY, { mode: mode.value, total: total.value, left: left.value, endsAt: endsAt.value } satisfies Saved)
}
/** 照現在的時間算還剩多少。 */
function sync(): void {
  const end = endsAt.value
  if (end === undefined) return
  left.value = Math.max(0, Math.ceil((end - Date.now()) / 1000))
  if (left.value) return
  endsAt.value = undefined
  keep()
  onEnd?.(mode.value, total.value, end)
}
function pause(): void {
  sync()
  if (!running.value) return
  endsAt.value = undefined
  keep()
}
function reset(seconds = total.value): void {
  endsAt.value = undefined
  total.value = seconds
  left.value = seconds
  keep()
}
function start(): void {
  if (running.value) return
  if (!left.value) reset()
  endsAt.value = Date.now() + left.value * 1000
  keep()
}
/** 換成專注或休息，不開始。 */
function ready(next: Mode, seconds: number): void {
  mode.value = next
  part = Date.now()
  reset(seconds)
}
function begin(next: Mode, seconds: number): void {
  ready(next, seconds)
  start()
}
const toggle = (): void => (running.value ? pause() : start())
/** 接著上次的倒數；關掉的時候走完的，現在就算結束。 */
function restore(done: NonNullable<typeof onEnd>): void {
  onEnd = done
  const old = readSetting<Saved | null>(KEY, null)
  if (!old || total.value) return
  mode.value = old.mode
  total.value = old.total
  left.value = old.left
  endsAt.value = old.endsAt
  if (running.value) keep()
  sync()
}

export const timer = { part: (): string => String(part), mode, total, left, running, begun, sync, start, pause, reset, ready, toggle, begin, restore }
