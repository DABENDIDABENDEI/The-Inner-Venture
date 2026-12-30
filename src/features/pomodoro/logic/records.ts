// 專注記錄的統計：某一天完成多少、和某位角色累計多久、照日期分組。
import type { PomoRecord, PomoToday } from '../types'

export function dayOf(at: number): string {
  const d = new Date(at)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

const sum = (rows: PomoRecord[]): number => rows.reduce((n, r) => n + r.minutes, 0)

export function totalOf(rows: PomoRecord[], day: string): PomoToday {
  const of = rows.filter((r) => dayOf(r.at) === day)
  return { done: of.filter((r) => r.full).length, minutes: sum(of) }
}
export const togetherWith = (rows: PomoRecord[], characterId?: string): number => (characterId ? sum(rows.filter((r) => r.characterId === characterId)) : 0)

export interface DayGroup extends PomoToday { day: string; rows: PomoRecord[] }
/** rows 要新的在前面。 */
export function byDay(rows: PomoRecord[]): DayGroup[] {
  return [...new Set(rows.map((r) => dayOf(r.at)))].map((day) => ({ day, rows: rows.filter((r) => dayOf(r.at) === day), ...totalOf(rows, day) }))
}
