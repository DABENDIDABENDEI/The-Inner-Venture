// 手機上的時間：每十秒看一次，換分鐘時才會變。
import { computed, onUnmounted, ref } from 'vue'
import { formatMonthDayWeekday, formatTime } from '@/core/i18n'
import { hashOf } from '@/core/scenes'

export function useClock() {
  const now = ref(new Date())
  const timer = setInterval(() => { now.value = new Date() }, 10_000)
  onUnmounted(() => clearInterval(timer))
  return { now, time: computed(() => formatTime(now.value)), date: computed(() => formatMonthDayWeekday(now.value)) }
}
/** 電量：早上滿的，越晚越少；每支手機用電的習慣不一樣。 */
export function batteryOf(id: string, now: Date): number {
  const awake = (now.getHours() + 17) % 24 + now.getMinutes() / 60
  return Math.max(6, Math.round(100 - awake * (2.6 + (hashOf(id) % 16) / 10)))
}
