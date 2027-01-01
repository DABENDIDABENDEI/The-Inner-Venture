// 完成的計劃下面的留言：角色說的和你回的。一件計劃加一個日期算一串，重複的計劃每天分開。
import { emit } from '@/core/events'
import { collection, newId } from '@/core/storage'
import type { NewRemark, Remark } from '../types'

const db = collection<Remark>('calendar_remarks', [], () => undefined)
async function write<T>(change: (rows: Remark[]) => T): Promise<T> {
  const result = await db.update(change)
  emit('calendar:changed', undefined)
  return result
}
const keep = (rows: Remark[], good: (r: Remark) => boolean): void => { rows.splice(0, rows.length, ...rows.filter(good)) }

/** 某一天的，早的在前面。 */
export const remarksOn = async (date: string): Promise<Remark[]> => (await db.list()).filter((r) => r.date === date).sort((a, b) => a.at - b.at)
export const addRemarks = (list: NewRemark[]): Promise<Remark[]> => write((rows) => {
  const added = list.map((r, i) => ({ ...r, id: newId(), at: Date.now() + i }))
  rows.push(...added)
  return added
})
/** 打開看過了，泡泡就不再亮。沒有新的就不寫。 */
export async function readRemarks(planId: string, date: string): Promise<void> {
  const mine = (r: Remark): boolean => r.planId === planId && r.date === date && !!r.fresh
  if ((await db.list()).some(mine)) await write((rows) => { for (const r of rows.filter(mine)) delete r.fresh })
}
export const removeRemark = (id: string): Promise<void> => write((rows) => keep(rows, (r) => r.id !== id))
/** 計劃刪掉了，留言也一起。date：只刪那一天的。 */
export async function dropRemarks(planId: string, date?: string): Promise<void> {
  const gone = (r: Remark): boolean => r.planId === planId && (!date || r.date === date)
  if ((await db.list()).some(gone)) await write((rows) => keep(rows, (r) => !gone(r)))
}
