import { companionFor, getMe, SAMPLE_CHARACTER } from '@/core/identity'
import { collection } from '@/core/storage'
import type { CalendarRepo } from './repo'
import type { DayRecord, Mood, Owner } from '../types'
import { MY_MOODS, HIS_MOODS, MY_NOTES, HIS_NOTES, MY_TASKS, HIS_TASKS, phaseOf } from './mockFixtures'

/** 使用者改過的地方，蓋在範例上面。key 是「誰/日期」，待辦再加「/待辦 ID」。 */
interface Mark { key: string; mood?: Mood; period?: boolean; done?: boolean }
type Marks = Map<string, Mark>
const db = collection<Mark>('calendar_marks', [], () => undefined)
const marks = async (): Promise<Marks> => new Map((await db.list()).map((m) => [m.key, m]))
const mark = (key: string, patch: Omit<Mark, 'key'>): Promise<void> => db.update((rows) => {
  const old = rows.find((m) => m.key === key)
  if (old) Object.assign(old, patch)
  else rows.push({ key, ...patch })
})
/** 日期去掉補零，和 buildDay 的 key 一致。 */
const keyOf = (ownerId: string, date: string): string => `${ownerId}/${date.split('-').map(Number).join('-')}`

function isPast(year: number, month: number, day: number): boolean {
  const now = new Date()
  const target = new Date(year, month - 1, day)
  return target <= now
}

function buildDay(saved: Marks, ownerId: string, year: number, month: number, day: number): DayRecord {
  const self = ownerId === 'me'
  const key = `${ownerId}/${year}-${month}-${day}`
  // 別的角色沒有範例內容，日曆從空的開始。
  const his = ownerId === SAMPLE_CHARACTER
  const moods = self ? MY_MOODS : his ? HIS_MOODS : []
  const mood = saved.get(key)?.mood ?? (isPast(year, month, day) && moods.length ? moods[(day - 1) % moods.length] : undefined)
  const tasks = ((self ? MY_TASKS : his ? HIS_TASKS : {})[day] ?? []).map((task) => ({
    ...task, done: saved.get(`${key}/${task.id}`)?.done ?? task.done,
  }))
  const base = phaseOf(day)
  const marked = saved.get(key)?.period
  const phase = marked === undefined ? base : marked ? 'period' : base === 'period' ? 'none' : base
  return { day, mood, phase: self ? phase : 'none', note: (self ? MY_NOTES : his ? HIS_NOTES : {})[day], tasks }
}

const repo: CalendarRepo = {
  async marked(date) {
    const { mood, period } = (await marks()).get(keyOf('me', date)) ?? {}
    return { mood, period }
  },
  async listOwners() {
    const [me, him] = await Promise.all([getMe(), companionFor('calendar')])
    const self: Owner = { id: 'me', kind: 'self', name: me?.name ?? '', avatarSeed: me?.seed ?? 4, avatarId: me?.avatarId }
    return him ? [self, { id: him.id, kind: 'char', name: him.name, avatarSeed: him.seed, avatarId: him.avatarId }] : [self]
  },
  async getMonth(ownerId, year, month) {
    const count = new Date(year, month, 0).getDate()
    const saved = await marks()
    const days = Array.from({ length: count }, (_, i) => buildDay(saved, ownerId, year, month, i + 1))
    return { ownerId, year, month, days, forecast: ownerId === 'me' ? { start: 15, end: 19 } : undefined }
  },
  async getDayPlan(ownerId, date) {
    const [y, m, d] = date.split('-').map(Number)
    const day = buildDay(await marks(), ownerId, y, m, d)
    return { date, mood: day.mood, weather: '台北 16° 阴', tasks: day.tasks }
  },
  setMood: (ownerId, date, mood) => mark(keyOf(ownerId, date), { mood }),
  async toggleTask(ownerId, date, taskId) {
    const task = (await repo.getDayPlan(ownerId, date)).tasks.find((x) => x.id === taskId)
    await mark(`${keyOf(ownerId, date)}/${taskId}`, { done: !task?.done })
  },
  setPeriod: (ownerId, date, period) => mark(keyOf(ownerId, date), { period }),
}

export default repo
