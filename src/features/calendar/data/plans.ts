// 計劃的存取。重複的只存一份，看某一天時才換成那天的樣子。
import { emit } from '@/core/events'
import { collection, newId } from '@/core/storage'
import { todayKey, toKey, toNum } from '../logic/dates'
import { occursOn, onDay } from '../logic/repeat'
import type { Task, TaskDraft } from '../types'
import { HIS_TASKS } from './samples'

const db = collection<Task>('calendar_tasks', HIS_TASKS, () => undefined)
/** 改完說一聲，別的畫面（番茄鐘）才會重讀。 */
async function write<T>(change: (rows: Task[]) => T): Promise<T> {
  const result = await db.update(change)
  emit('calendar:changed', undefined)
  return result
}
/** 有時間的照時間排在前面，其他照新增的順序。 */
const inOrder = (a: Task, b: Task): number => (a.time ?? '99').localeCompare(b.time ?? '99') || a.createdAt - b.createdAt
const flip = (days: string[] = [], date: string): string[] => (days.includes(date) ? days.filter((d) => d !== date) : [...days, date])

export const plansOf = async (ownerId: string): Promise<Task[]> => (await db.list()).filter((k) => k.ownerId === ownerId).sort(inOrder)
export const plansOn = (plans: Task[], date: string): Task[] => plans.filter((k) => occursOn(k, date)).map((k) => onDay(k, date))

/** from 起幾天內的，早的在前面。重複的只給今天起最近的那一次。 */
export function plansAhead(plans: Task[], from: string, days: number): Task[] {
  const [start, today] = [toNum(from), toNum(todayKey())]
  return plans.flatMap((k) => {
    const first = k.repeat ? Math.max(start, today, toNum(k.date)) : toNum(k.date)
    if (!k.repeat) return first >= start && first <= start + days ? [k] : []
    for (let n = first; n <= start + days; n++) if (occursOn(k, toKey(n))) return [onDay(k, toKey(n))]
    return []
  }).sort((a, b) => a.date.localeCompare(b.date) || inOrder(a, b))
}

/** 改成重複或不重複時，已經做完的那天還是做完的。 */
function rewrite(row: Task, draft: Omit<TaskDraft, 'id'>): void {
  const doneOn = row.repeat ? row.doneOn : row.done ? [row.date] : undefined
  Object.assign(row, { ...draft, end: draft.time ? draft.end : undefined, repeat: draft.repeat, remind: draft.remind }, draft.repeat ? { doneOn, done: false } : { doneOn: undefined, skip: undefined, done: row.repeat ? !!doneOn?.includes(draft.date) : row.done })
}
export const savePlan = (ownerId: string, { id, ...draft }: TaskDraft): Promise<void> => write((rows) => {
  const row = rows.find((k) => k.id === id)
  if (row) rewrite(row, draft)
  else rows.push({ id: newId(), ownerId, ...draft, done: false, createdAt: Date.now() })
})
export const removePlan = (id: string, date?: string): Promise<void> => write((rows) => {
  const row = rows.find((k) => k.id === id)
  if (date && row?.repeat) row.skip = [...row.skip ?? [], date]
  else rows.splice(0, rows.length, ...rows.filter((k) => k.id !== id))
})
/** 完成時發 calendar:task-done，取消完成不發。by：角色幫你標的。 */
export async function togglePlan(id: string, date?: string, by?: string): Promise<void> {
  const done = await write((rows) => {
    const row = rows.find((k) => k.id === id)
    if (!row) return
    const day = date ?? row.date
    if (row.repeat) row.doneOn = flip(row.doneOn, day)
    else row.done = !row.done
    // 只有你的計劃算，角色的是角色自己做的。
    return row.ownerId === 'me' && (row.repeat ? row.doneOn?.includes(day) : row.done) ? { id, date: day, name: row.name } : undefined
  })
  if (done) emit('calendar:task-done', { ...done, ...(by ? { by } : {}) })
}
/** id 是選好的那一件；沒選就找當天同名的，再沒有就新增一件完成的。 */
export const addFocus = (ownerId: string, date: string, name: string, minutes: number, id?: string): Promise<void> => write((rows) => {
  const row = rows.find((k) => k.ownerId === ownerId && k.id === id) ?? rows.find((k) => k.ownerId === ownerId && k.name === name && occursOn(k, date))
  if (!row) return void rows.push({ id: newId(), ownerId, date, name, done: true, focus: minutes, log: true, createdAt: Date.now() })
  // 舊資料沒寫是不是自動記的，先照原本的樣子補上。
  row.log ??= !!row.focus
  if (row.repeat) row.focusOn = { ...row.focusOn, [date]: (row.focusOn?.[date] ?? 0) + minutes }
  else row.focus = (row.focus ?? 0) + minutes
})
