import { computed } from 'vue'
import { useRepoQuery } from '@/core/feature'
import { currentLocale } from '@/core/i18n'
import type { CalendarRepo } from '../data/repo'
import { buildMonthCells } from '../logic/monthCells'
import { stripPosition } from '../logic/forecastStrip'

/** 主畫面日曆小組件：這個月、今天、經期預測。weekCells 是今天那一週（4x2 用），weekday 是今天星期幾（2x2 用）。 */
export function useMonthWidget() {
  const today = new Date()
  const year = today.getFullYear()
  const month = today.getMonth() + 1
  const { data, loading, error, reload } = useRepoQuery<CalendarRepo, Awaited<ReturnType<CalendarRepo['getMonth']>>>(
    'calendar', (repo) => repo.getMonth('me', year, month),
  )
  const cells = computed(() => (data.value ? buildMonthCells(year, month, data.value.days, today) : []).map((c) => ({
    ...c, strip: c.kind === 'day' ? stripPosition(c.record.day, data.value?.forecast) : null,
  })))
  const weekCells = computed(() => {
    const i = cells.value.findIndex((c) => c.kind === 'day' && c.isToday)
    const row = Math.max(0, Math.floor(i / 7))
    return cells.value.slice(row * 7, row * 7 + 7)
  })
  const weekday = computed(() => new Intl.DateTimeFormat(currentLocale(), { weekday: 'long' }).format(today))
  const monthEn = new Intl.DateTimeFormat('en', { month: 'long' }).format(today)
  const monthLocal = computed(() => new Intl.DateTimeFormat(currentLocale(), { month: 'long' }).format(today))
  return { data, loading, error, reload, cells, weekCells, year, month, day: today.getDate(), weekday, monthEn, monthLocal }
}
