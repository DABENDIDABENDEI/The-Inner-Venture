// 專注內容、時長和白噪音的選擇。
import { computed, ref } from 'vue'
import { readSetting, writeSetting } from '@/core/storage'
import type { PomoOptions } from '../types'

const DEFAULTS: PomoOptions = { task: '', focus: 25, rest: 5, noise: 'rain' }
const KEY = 'pomodoro.options'
const saved = ref<PomoOptions>({ ...DEFAULTS, ...readSetting<Partial<PomoOptions>>(KEY, {}) })

export const options = computed({
  get: () => saved.value,
  set: (next: PomoOptions) => {
    saved.value = { ...next, task: next.task.trim() }
    writeSetting(KEY, saved.value)
  },
})
