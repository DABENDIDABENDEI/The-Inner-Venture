// 某一天的頁面：心情、日記、計劃和下面的留言。
import { computed, ref, shallowRef, onBeforeUnmount, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { on } from '@/core/events'
import type { DayPlan, Mood, TaskDraft } from '../types'
import { careMood } from '../logic/care'
import { readDate, todayKey } from '../logic/dates'
import { change, loadCalendar } from './useCalendar'
import type { Show } from './useFlight'

/** show：換成新的內容時怎麼顯示（動畫）。 */
export function useDayPlan(show: Show = async (update) => { await update() }) {
  const { query } = useRoute()
  const date = readDate(query.date) ?? todayKey()
  const ownerId = String(query.owner ?? 'me')
  const plan = shallowRef<DayPlan>()
  const loading = ref(true)
  const error = ref<unknown>(null)

  /** 正在改的時候又有別人改了（例如角色剛好留言），改完再讀一次。 */
  let missed = false
  let acting = 0
  async function load(): Promise<void> {
    loading.value = true
    missed = false
    error.value = null
    try {
      plan.value = await (await loadCalendar()).getDayPlan(ownerId, date)
    } catch (err) {
      error.value = err
    } finally {
      loading.value = false
    }
  }
  const act = async (run: Parameters<typeof change>[0], tick?: Parameters<Show>[1]): Promise<boolean> => {
    acting += 1
    try {
      const saved = change(run)
      await show(async () => { if (await saved) await load() }, tick)
      return await saved
    } finally {
      acting -= 1
      if (!acting && missed) void show(load)
    }
  }
  /** 再點一次同一個心情就是取消。 */
  const setMood = async (picked: Mood): Promise<void> => {
    const mood = plan.value?.mood === picked ? undefined : picked
    if (await act((repo) => repo.setMood(ownerId, date, mood)) && ownerId === 'me' && date === todayKey()) void careMood(mood)
  }
  const setNote = (note: string) => act((repo) => repo.setNote(ownerId, date, note))
  const toggle = (id: string) => act((repo) => repo.toggleTask(id, date), { id, done: !plan.value?.tasks.find((k) => k.id === id)?.done })
  const save = (task: TaskDraft) => act((repo) => repo.saveTask(ownerId, task))
  const remove = (id: string, only?: string) => act((repo) => repo.removeTask(id, only))

  const done = computed(() => plan.value?.tasks.filter((k) => k.done) ?? [])
  const todo = computed(() => plan.value?.tasks.filter((k) => !k.done) ?? [])
  onMounted(load)
  // 角色在背後留言、更新計劃時也要跟著變。
  onBeforeUnmount(on('calendar:changed', () => { if (acting) missed = true; else void show(load) }))
  return { plan, loading, error, reload: load, done, todo, setMood, setNote, toggle, save, remove, date, own: ownerId === 'me' }
}
