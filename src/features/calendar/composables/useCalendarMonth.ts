// 月檢視的狀態：看誰的、哪一個月、選中哪一天。
import { computed, ref, shallowRef, watch, onMounted } from 'vue'
import { useI18n } from '@/core/i18n'
import { showToast, useKept } from '@/ui'
import { carePeriod } from '../logic/care'
import type { Body } from '../logic/body'
import type { MonthData, Owner, PeriodChange } from '../types'
import { dateKey, todayKey, toNum } from '../logic/dates'
import { buildMonthCells, shiftMonth } from '../logic/monthCells'
import { rangeText } from '../logic/statusText'
import { change, loadCalendar } from './useCalendar'

export function useCalendarMonth() {
  const { t } = useI18n()
  const today = new Date()
  const owners = shallowRef<Owner[]>([])
  // 看完某一天的計畫返回時，還停在同一個月、同一天。
  const ownerId = useKept('owner', 'me')
  const ym = useKept('month', { year: today.getFullYear(), month: today.getMonth() + 1 })
  const selected = useKept('day', today.getDate())
  const data = shallowRef<MonthData>()
  const loading = ref(true)
  const error = ref<unknown>(null)

  async function load(): Promise<void> {
    loading.value = true
    error.value = null
    try {
      const repo = await loadCalendar()
      if (!owners.value.length) owners.value = await repo.listOwners()
      data.value = await repo.getMonth(ownerId.value, ym.value.year, ym.value.month)
    } catch (err) {
      error.value = err
    } finally {
      loading.value = false
    }
  }

  const owner = computed(() => owners.value.find((o) => o.id === ownerId.value))
  const cells = computed(() => (data.value ? buildMonthCells(data.value.year, data.value.month, data.value.days, today) : []))
  const selectedDay = computed(() => data.value?.days.find((d) => d.day === selected.value))
  const status = computed(() => data.value?.cycle)
  const go = (delta: number): void => {
    ym.value = shiftMonth(ym.value.year, ym.value.month, delta)
    selected.value = 1
  }

  /** 改選中那天的經期標記，說明影響到哪幾天。 */
  async function setPeriod(kind: PeriodChange): Promise<void> {
    const date = dateKey(ym.value.year, ym.value.month, selected.value)
    await change(async (repo) => showToast(t(`calendar.cycle.changed.${kind}`, { range: rangeText(await repo.setPeriod(date, kind)) })))
    if (kind === 'on' && [0, 1].includes(toNum(todayKey()) - toNum(date))) void carePeriod()
    await load()
  }

  async function setBody(body: Body): Promise<void> {
    await change((repo) => repo.setBody(dateKey(ym.value.year, ym.value.month, selected.value), body))
    await load()
  }

  /** 換一位角色的日曆來看。 */
  async function visit(id: string): Promise<void> {
    owners.value = await (await loadCalendar()).listOwners()
    ownerId.value = id
  }

  watch([ownerId, ym], load)
  onMounted(load)
  return { visit, owners, owner, ownerId, ym, selected, selectedDay, cells, loading, error, reload: load, go, today, status, setPeriod, setBody }
}
