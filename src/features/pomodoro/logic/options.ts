// 專注內容、時長、聲音的選擇。
import { computed, ref } from 'vue'
import { readSetting, writeSetting } from '@/core/storage'
import { LIMITS, type PomoOptions } from '../types'

const DEFAULTS: PomoOptions = { task: '', focus: 25, rest: 5, every: 0, long: 15, auto: false, noise: 'rain' }
const KEY = 'pomodoro.options'
const saved = ref<PomoOptions>({ ...DEFAULTS, ...readSetting<Partial<PomoOptions>>(KEY, {}) })

/** 填的數字收在可以用的範圍裡。 */
export function within(key: keyof typeof LIMITS, n: number): number {
  const [min, max] = LIMITS[key]
  return Number.isFinite(n) ? Math.min(max, Math.max(min, Math.round(n))) : min
}

export const options = computed({
  get: () => saved.value,
  set: (next: PomoOptions) => {
    saved.value = {
      ...next, task: next.task.trim(), focus: within('focus', next.focus), rest: within('rest', next.rest), long: within('long', next.long),
      every: next.every ? within('every', next.every) : 0,
    }
    writeSetting(KEY, saved.value)
  },
})
