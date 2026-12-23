// 月檢視的狀態：看誰的、哪一個月、選中哪一天。
import { computed, ref, shallowRef, watch, onMounted } from 'vue'
import { loadRepo } from '@/core/feature'
import type { CalendarRepo } from '../data/repo'
import type { MonthData, Owner } from '../types'
import { buildMonthCells, dateKey, shiftMonth } from '../logic/monthCells'

export function useCalendarMonth() {
  const today = new Date()
  const owners = shallowRef<Owner[]>([])
  const ownerId = ref('me')
  const ym = ref({ year: today.getFullYear(), month: today.getMonth() + 1 })
  const selected = ref(today.getDate())
  const data = shallowRef<MonthData>()
  const loading = ref(true)
  const error = ref<unknown>(null)

  async function load(): Promise<void> {
    loading.value = true
    error.value = null
    try {
      const repo = await loadRepo<CalendarRepo>('calendar')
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
  const go = (delta: number): void => {
    ym.value = shiftMonth(ym.value.year, ym.value.month, delta)
    selected.value = 1
  }

  /** 把選中的那天標成經期，或取消標記。 */
  async function togglePeriod(): Promise<void> {
    const day = selectedDay.value
    if (!day) return
    const date = dateKey(ym.value.year, ym.value.month, day.day)
    await (await loadRepo<CalendarRepo>('calendar')).setPeriod(ownerId.value, date, day.phase !== 'period')
    await load()
  }

  /** 換一位角色的日曆來看。 */
  async function visit(id: string): Promise<void> {
    owners.value = await (await loadRepo<CalendarRepo>('calendar')).listOwners()
    ownerId.value = id
  }

  watch([ownerId, ym], load)
  onMounted(load)
  return { visit, owners, owner, ownerId, ym, selected, selectedDay, cells, loading, error, reload: load, go, today, togglePeriod }
}
