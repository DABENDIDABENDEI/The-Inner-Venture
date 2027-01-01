import { companionFor, getMe, SAMPLE_CHARACTER } from '@/core/identity'
import { collection, readSetting, writeSetting } from '@/core/storage'
import { commonSigns, isEmpty, type Body } from '../logic/body'
import { DEFAULT_CYCLE, markLast, markOff, markOn, phaseAt, readCycle, statusOf, type Cycle, type CycleSetting } from '../logic/cycle'
import { dateKey, toKey, toNum, todayKey } from '../logic/dates'
import { duePeriod, dueTasks } from '../logic/remind'
import type { DayRecord, Mood, Owner, Task } from '../types'
import { addFocus, plansAhead, plansOf, plansOn, removePlan, savePlan, togglePlan } from './plans'
import { addRemarks, dropRemarks, readRemarks, remarksOn, removeRemark } from './remarks'
import type { CalendarRepo } from './repo'
import { HIS_MOODS, HIS_NOTES } from './samples'

/** 每一天記的東西。key 是「誰/年-月-日」，月和日沒有補零（舊資料就是這樣存的）。 */
interface Mark { key: string; mood?: Mood; period?: boolean; note?: string; body?: Body }
const db = collection<Mark>('calendar_marks', [], () => undefined)
const CYCLE = 'calendar.cycle'
/** 常見症狀看最近幾天。 */
const RECENT_DAYS = 90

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
  const kept = rows.filter((m) => m.mood || m.period || m.note || m.body || !m.key.startsWith(`${ME}/`))
  rows.splice(0, rows.length, ...kept)
})

const setting = (): CycleSetting => ({ ...DEFAULT_CYCLE, ...readSetting<Partial<CycleSetting>>(CYCLE, {}) })
function cycleOf(rows: Mark[]): Cycle {
  const days = rows.filter((m) => m.period && m.key.startsWith(`${ME}/`)).map((m) => toNum(m.key.slice(ME.length + 1)))
  return readCycle(days, toNum(todayKey()), setting())
}

interface Saved { marks: Map<string, Mark>; tasks: Task[]; cycle?: Cycle }
async function readAll(ownerId: string): Promise<Saved> {
  const [rows, tasks] = await Promise.all([db.list(), plansOf(ownerId)])
  return { marks: new Map(rows.map((m) => [m.key, m])), tasks, cycle: ownerId === ME ? cycleOf(rows) : undefined }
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
    body: found?.body,
    tasks: plansOn(saved.tasks, date),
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
    const { mood, note, body, tasks } = buildDay(await readAll(ownerId), ownerId, date)
    return { date, mood, note, body, tasks, remarks: ownerId === ME ? await remarksOn(date) : [] }
  },
  setMood: (ownerId, date, mood) => mark(ownerId, [date], { mood }),
  setNote: (ownerId, date, note) => mark(ownerId, [date], { note: note.trim() || undefined }),
  upcoming: async (from, days) => plansAhead(await plansOf(ME), from, days),
  saveTask: savePlan,
  addFocus: (date, name, minutes, id) => addFocus(ME, date, name, minutes, id),
  async removeTask(id, date) {
    await removePlan(id, date)
    await dropRemarks(id, date)
  },
  toggleTask: togglePlan,
  addRemarks, removeRemark, readRemarks,
  setBody: (date, body) => mark(ME, [date], { body: isEmpty(body) ? undefined : body }),
  async setPeriod(date, change) {
    const cycle = cycleOf(await db.list())
    const { on, off, range } = { on: markOn, off: markOff, last: markLast }[change](cycle, toNum(date))
    if (on.length) await mark(ME, on.map(toKey), { period: true })
    if (off.length) await mark(ME, off.map(toKey), { period: undefined })
    return range
  },
  async cycle() {
    const rows = await db.list()
    const c = cycleOf(rows)
    const recent = rows.filter((m) => m.body && m.key.startsWith(`${ME}/`) && toNum(m.key.slice(ME.length + 1)) > c.today - RECENT_DAYS)
    const history = c.runs.map((r, i) => ({ ...r, gap: i ? r.start - c.runs[i - 1].start : undefined })).reverse()
    return { setting: setting(), status: statusOf(c), cycle: c.cycle, length: c.length, history, predicted: c.predicted, common: commonSigns(recent.map((m) => m.body!)) }
  },
  async setCycle(next) { writeSetting(CYCLE, next) },
  async reminders(from, to) {
    const { tasks, cycle } = await readAll(ME)
    const soon = cycle && !cycle.late ? cycle.predicted[0] : undefined
    return [...dueTasks(tasks, from, to), ...duePeriod(soon, setting().remind, from, to)].sort((a, b) => a.at - b.at)
  },
}

export default repo
