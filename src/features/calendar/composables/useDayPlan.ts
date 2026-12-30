// 某一天的頁面：心情、日記、計劃清單、完成和未完成分頁。
import { computed, ref, shallowRef, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import type { DayPlan, Mood, TaskDraft } from '../types'
import { careMood } from '../logic/care'
import { readDate, todayKey } from '../logic/dates'
import { change, loadCalendar } from './useCalendar'

export function useDayPlan() {
  const { query } = useRoute()
  const date = readDate(query.date) ?? todayKey()
  const ownerId = String(query.owner ?? 'me')
  const plan = shallowRef<DayPlan>()
  const loading = ref(true)
  const error = ref<unknown>(null)
  const tab = ref<'todo' | 'done'>('todo')

  async function load(): Promise<void> {
    loading.value = true
    error.value = null
    try {
      plan.value = await (await loadCalendar()).getDayPlan(ownerId, date)
    } catch (err) {
      error.value = err
    } finally {
      loading.value = false
    }
  }
  const act = async (run: Parameters<typeof change>[0]): Promise<boolean> => {
    const ok = await change(run)
    if (ok) await load()
    return ok
  }
  /** 再點一次同一個心情就是取消。 */
  const setMood = async (picked: Mood): Promise<void> => {
    const mood = plan.value?.mood === picked ? undefined : picked
    if (await act((repo) => repo.setMood(ownerId, date, mood)) && ownerId === 'me' && date === todayKey()) void careMood(mood)
  }
  const setNote = (note: string) => act((repo) => repo.setNote(ownerId, date, note))
  const toggle = (id: string) => act((repo) => repo.toggleTask(id, date))
  const save = (task: TaskDraft) => act((repo) => repo.saveTask(ownerId, task))
  const remove = (id: string, only?: string) => act((repo) => repo.removeTask(id, only))

  const done = computed(() => plan.value?.tasks.filter((k) => k.done) ?? [])
  const todo = computed(() => plan.value?.tasks.filter((k) => !k.done) ?? [])
  const rows = computed(() => (tab.value === 'done' ? done.value : todo.value))
  const [y, m, d] = date.split('-').map(Number)
  onMounted(load)
  return { plan, loading, error, reload: load, tab, done, todo, rows, setMood, setNote, toggle, save, remove, date, own: ownerId === 'me', ymd: { y, m, d } }
}
