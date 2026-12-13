// 今日計畫頁的狀態：心情、待辦清單、完成和未完成分頁。
import { computed, ref, shallowRef, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { loadRepo } from '@/core/feature'
import type { CalendarRepo } from '../data/repo'
import type { DayPlan, Mood } from '../types'
import { dateKey } from '../logic/monthCells'

export function useDayPlan() {
  const route = useRoute()
  const now = new Date()
  const date = String(route.query.date ?? dateKey(now.getFullYear(), now.getMonth() + 1, now.getDate()))
  const ownerId = String(route.query.owner ?? 'me')
  const plan = shallowRef<DayPlan>()
  const loading = ref(true)
  const error = ref<unknown>(null)
  const tab = ref<'todo' | 'done'>('todo')

  async function load(): Promise<void> {
    loading.value = true
    error.value = null
    try {
      plan.value = await (await loadRepo<CalendarRepo>('calendar')).getDayPlan(ownerId, date)
    } catch (err) {
      error.value = err
    } finally {
      loading.value = false
    }
  }

  async function setMood(mood: Mood): Promise<void> {
    await (await loadRepo<CalendarRepo>('calendar')).setMood(ownerId, date, mood)
    await load()
  }

  async function toggle(taskId: string): Promise<void> {
    await (await loadRepo<CalendarRepo>('calendar')).toggleTask(ownerId, date, taskId)
    await load()
  }

  const done = computed(() => plan.value?.tasks.filter((k) => k.done) ?? [])
  const todo = computed(() => plan.value?.tasks.filter((k) => !k.done) ?? [])
  const rows = computed(() => (tab.value === 'done' ? done.value : todo.value))
  const [y, m, d] = date.split('-').map(Number)
  onMounted(load)
  return { plan, loading, error, reload: load, tab, done, todo, rows, setMood, toggle, ymd: { y, m, d } }
}
