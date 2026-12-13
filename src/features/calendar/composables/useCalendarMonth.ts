// 月檢視的狀態：看誰的、哪一個月、選中哪一天。
import { computed, ref, shallowRef, watch, onMounted } from 'vue'
import { loadRepo } from '@/core/feature'
import type { CalendarRepo } from '../data/repo'
import type { MonthData, Owner } from '../types'
import { buildMonthCells, shiftMonth } from '../logic/monthCells'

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

  watch([ownerId, ym], load)
  onMounted(load)
  return { owners, owner, ownerId, ym, selected, selectedDay, cells, loading, error, reload: load, go, today }
}
