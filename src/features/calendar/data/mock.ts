import { companionFor, getMe, SAMPLE_CHARACTER } from '@/core/identity'
import { collection, newId, readSetting, writeSetting } from '@/core/storage'
import { DEFAULT_CYCLE, markLast, markOff, markOn, phaseAt, readCycle, statusOf, type Cycle, type CycleSetting } from '../logic/cycle'
import { dateKey, toKey, toNum, todayKey } from '../logic/dates'
import type { DayRecord, Mood, Owner, Task } from '../types'
import type { CalendarRepo } from './repo'
import { HIS_MOODS, HIS_NOTES, HIS_TASKS } from './samples'

/** 每一天記的東西。key 是「誰/年-月-日」，月和日沒有補零（舊資料就是這樣存的）。 */
interface Mark { key: string; mood?: Mood; period?: boolean; note?: string }
const db = collection<Mark>('calendar_marks', [], () => undefined)
const tasks = collection<Task>('calendar_tasks', HIS_TASKS, () => undefined)
const CYCLE = 'calendar.cycle'

const ME = 'me'
const keyOf = (ownerId: string, date: string): string => `${ownerId}/${date.split('-').map(Number).join('-')}`

/** 改幾天的標記；清空的那些不留著。 */
const mark = (ownerId: string, dates: string[], patch: Omit<Mark, 'key'>): Promise<void> => db.update((rows) => {
  for (const key of dates.map((d) => keyOf(ownerId, d))) {
    const row = rows.find((m) => m.key === key)
    if (row) Object.assign(row, patch)
    else rows.push({ key, ...patch })
  }
  // 範例角色的心情清掉後要記得是清掉的，不能刪掉那一列。
  const kept = rows.filter((m) => m.mood || m.period || m.note || !m.key.startsWith(`${ME}/`))
  rows.splice(0, rows.length, ...kept)
})

const setting = (): CycleSetting => ({ ...DEFAULT_CYCLE, ...readSetting<Partial<CycleSetting>>(CYCLE, {}) })
function cycleOf(rows: Mark[]): Cycle {
  const days = rows.filter((m) => m.period && m.key.startsWith(`${ME}/`)).map((m) => toNum(m.key.slice(ME.length + 1)))
  return readCycle(days, toNum(todayKey()), setting())
}

/** 有時間的照時間排在前面，其他照新增的順序。 */
const inOrder = (a: Task, b: Task): number => (a.time ?? '99').localeCompare(b.time ?? '99') || a.createdAt - b.createdAt

interface Saved { marks: Map<string, Mark>; tasks: Task[]; cycle?: Cycle }
async function readAll(ownerId: string): Promise<Saved> {
  const [rows, all] = await Promise.all([db.list(), tasks.list()])
  return { marks: new Map(rows.map((m) => [m.key, m])), tasks: all.filter((k) => k.ownerId === ownerId).sort(inOrder), cycle: ownerId === ME ? cycleOf(rows) : undefined }
}

function buildDay(saved: Saved, ownerId: string, date: string): DayRecord {
  const day = Number(date.slice(8))
  const found = saved.marks.get(keyOf(ownerId, date))
  const sample = ownerId === SAMPLE_CHARACTER && !(found && 'mood' in found) && date <= todayKey()
  const n = toNum(date)
  const phase = saved.cycle ? phaseAt(saved.cycle, n) : 'none'
  return {
    day, phase, canEnd: phase === 'period' && saved.cycle?.marked.has(n + 1),
    mood: found?.mood ?? (sample ? HIS_MOODS[(day - 1) % HIS_MOODS.length] : undefined),
    note: found?.note ?? (ownerId === SAMPLE_CHARACTER ? HIS_NOTES[day] : undefined),
    tasks: saved.tasks.filter((k) => k.date === date),
  }
}

const repo: CalendarRepo = {
  async listOwners() {
    const [me, him] = await Promise.all([getMe(), companionFor('calendar')])
    const self: Owner = { id: ME, kind: 'self', name: me?.name ?? '', avatarSeed: me?.seed ?? 4, avatarId: me?.avatarId }
    return him ? [self, { id: him.id, kind: 'char', name: him.name, avatarSeed: him.seed, avatarId: him.avatarId }] : [self]
  },
  async getMonth(ownerId, year, month) {
    const saved = await readAll(ownerId)
    const days = Array.from({ length: new Date(year, month, 0).getDate() }, (_, i) => buildDay(saved, ownerId, dateKey(year, month, i + 1)))
    return { ownerId, year, month, days, cycle: saved.cycle && statusOf(saved.cycle) }
  },
  async getDayPlan(ownerId, date) {
    const { mood, note, tasks: list } = buildDay(await readAll(ownerId), ownerId, date)
    return { date, mood, note, tasks: list }
  },
  setMood: (ownerId, date, mood) => mark(ownerId, [date], { mood }),
  setNote: (ownerId, date, note) => mark(ownerId, [date], { note: note.trim() || undefined }),
  saveTask: (ownerId, { id, ...draft }) => tasks.update((rows) => {
    const row = rows.find((k) => k.id === id)
    if (row) Object.assign(row, draft)
    else rows.push({ id: newId(), ownerId, ...draft, done: false, createdAt: Date.now() })
  }),
  addFocus: (date, name, minutes) => tasks.update((rows) => {
    const row = rows.find((k) => k.ownerId === ME && k.date === date && k.name === name)
    if (row) row.focus = (row.focus ?? 0) + minutes
    else rows.push({ id: newId(), ownerId: ME, date, name, done: true, focus: minutes, createdAt: Date.now() })
  }),
  removeTask: (id) => tasks.update((rows) => { rows.splice(0, rows.length, ...rows.filter((k) => k.id !== id)) }),
  toggleTask: (id) => tasks.update((rows) => {
    const row = rows.find((k) => k.id === id)
    if (row) row.done = !row.done
  }),
  async setPeriod(date, change) {
    const cycle = cycleOf(await db.list())
    const { on, off, range } = { on: markOn, off: markOff, last: markLast }[change](cycle, toNum(date))
    if (on.length) await mark(ME, on.map(toKey), { period: true })
    if (off.length) await mark(ME, off.map(toKey), { period: undefined })
    return range
  },
  async cycle() {
    const c = cycleOf(await db.list())
    const history = c.runs.map((r, i) => ({ ...r, gap: i ? r.start - c.runs[i - 1].start : undefined })).reverse()
    return { setting: setting(), status: statusOf(c), cycle: c.cycle, length: c.length, history, predicted: c.predicted }
  },
  async setCycle(next) { writeSetting(CYCLE, next) },
}

export default repo
