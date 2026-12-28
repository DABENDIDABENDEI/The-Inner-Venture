import { computed, ref } from 'vue'
import { useRepoQuery } from '@/core/feature'
import { currentLocale } from '@/core/i18n'
import type { CalendarRepo } from '../data/repo'
import { buildMonthCells } from '../logic/monthCells'
import { statusText } from '../logic/statusText'
import { stripPositions } from '../logic/strip'

/** 主畫面日曆小組件：這個月、今天、經期預測。weekCells 是今天那一週（4x2 用），weekday 是今天星期幾（2x2 用）。 */
export function useMonthWidget() {
  // 主畫面會一直留著，所以每次重讀都要重新看今天是哪一天。
  const today = ref(new Date())
  const year = computed(() => today.value.getFullYear())
  const month = computed(() => today.value.getMonth() + 1)
  const { data, loading, error, reload } = useRepoQuery<CalendarRepo, Awaited<ReturnType<CalendarRepo['getMonth']>>>(
    'calendar', async (repo) => {
      const now = new Date()
      const found = await repo.getMonth('me', now.getFullYear(), now.getMonth() + 1)
      today.value = now
      return found
    },
  )
  const strips = computed(() => stripPositions(data.value?.days.map((d) => d.phase) ?? []))
  const cells = computed(() => (data.value ? buildMonthCells(year.value, month.value, data.value.days, today.value) : [])
    .map((c) => ({ ...c, strip: c.kind === 'day' ? strips.value[c.record.day - 1] : null })))
  const status = computed(() => (data.value?.cycle ? statusText(data.value.cycle, true) : ''))
  const weekCells = computed(() => {
    const i = cells.value.findIndex((c) => c.kind === 'day' && c.isToday)
    const row = Math.max(0, Math.floor(i / 7))
    return cells.value.slice(row * 7, row * 7 + 7)
  })
  const weekday = computed(() => new Intl.DateTimeFormat(currentLocale(), { weekday: 'long' }).format(today.value))
  const monthEn = computed(() => new Intl.DateTimeFormat('en', { month: 'long' }).format(today.value))
  const monthLocal = computed(() => new Intl.DateTimeFormat(currentLocale(), { month: 'long' }).format(today.value))
  const day = computed(() => today.value.getDate())
  return { status, loading, error, reload, cells, weekCells, year, month, day, weekday, monthEn, monthLocal }
}
