import type { DayPlan, MonthData, Mood, Owner } from '../types'

/** 日曆的資料介面。畫面只透過它拿資料。 */
export interface CalendarRepo {
  /** 使用者自己標記過的（不含範例）。 */
  marked(date: string): Promise<{ mood?: Mood; period?: boolean }>
  listOwners(): Promise<Owner[]>
  getMonth(ownerId: string, year: number, month: number): Promise<MonthData>
  getDayPlan(ownerId: string, date: string): Promise<DayPlan>
  setMood(ownerId: string, date: string, mood: Mood): Promise<void>
  toggleTask(ownerId: string, date: string, taskId: string): Promise<void>
  /** 標記或取消某一天是經期（只有自己的日曆有經期）。 */
  setPeriod(ownerId: string, date: string, on: boolean): Promise<void>
}
