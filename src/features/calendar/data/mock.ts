import type { CalendarRepo } from './repo'
import type { DayRecord, Mood } from '../types'
import { OWNERS, MY_MOODS, HIS_MOODS, MY_NOTES, HIS_NOTES, MY_TASKS, HIS_TASKS, phaseOf } from './mockFixtures'

const moodOverrides = new Map<string, Mood>()
const doneOverrides = new Map<string, boolean>()
const periodOverrides = new Map<string, boolean>()

function isPast(year: number, month: number, day: number): boolean {
  const now = new Date()
  const target = new Date(year, month - 1, day)
  return target <= now
}

function buildDay(ownerId: string, year: number, month: number, day: number): DayRecord {
  const self = ownerId === 'me'
  const key = `${ownerId}/${year}-${month}-${day}`
  const moods = self ? MY_MOODS : HIS_MOODS
  const mood = moodOverrides.get(key) ?? (isPast(year, month, day) ? moods[(day - 1) % moods.length] : undefined)
  const tasks = ((self ? MY_TASKS : HIS_TASKS)[day] ?? []).map((task) => ({
    ...task, done: doneOverrides.get(`${key}/${task.id}`) ?? task.done,
  }))
  const base = phaseOf(day)
  const marked = periodOverrides.get(key)
  const phase = marked === undefined ? base : marked ? 'period' : base === 'period' ? 'none' : base
  return { day, mood, phase: self ? phase : 'none', note: (self ? MY_NOTES : HIS_NOTES)[day], tasks }
}

const repo: CalendarRepo = {
  async listOwners() {
    return OWNERS
  },
  async getMonth(ownerId, year, month) {
    const count = new Date(year, month, 0).getDate()
    const days = Array.from({ length: count }, (_, i) => buildDay(ownerId, year, month, i + 1))
    return { ownerId, year, month, days, forecast: ownerId === 'me' ? { start: 15, end: 19 } : undefined }
  },
  async getDayPlan(ownerId, date) {
    const [y, m, d] = date.split('-').map(Number)
    const day = buildDay(ownerId, y, m, d)
    return { date, mood: day.mood, weather: '台北 16° 阴', tasks: day.tasks }
  },
  async setMood(ownerId, date, mood) {
    const [y, m, d] = date.split('-').map(Number)
    moodOverrides.set(`${ownerId}/${y}-${m}-${d}`, mood)
  },
  async toggleTask(ownerId, date, taskId) {
    const [y, m, d] = date.split('-').map(Number)
    const key = `${ownerId}/${y}-${m}-${d}/${taskId}`
    const task = buildDay(ownerId, y, m, d).tasks.find((x) => x.id === taskId)
    doneOverrides.set(key, !task?.done)
  },
  async setPeriod(ownerId, date, on) {
    const [y, m, d] = date.split('-').map(Number)
    periodOverrides.set(`${ownerId}/${y}-${m}-${d}`, on)
  },
}

export default repo
