import type { CycleSetting, Run } from '../logic/cycle'
import type { CycleReport, DayPlan, MonthData, Mood, Owner, PeriodChange, TaskDraft } from '../types'

/** 日曆的資料介面。畫面只透過它拿資料。日期一律是 YYYY-MM-DD。 */
export interface CalendarRepo {
  listOwners(): Promise<Owner[]>
  getMonth(ownerId: string, year: number, month: number): Promise<MonthData>
  getDayPlan(ownerId: string, date: string): Promise<DayPlan>
  /** 不給 mood 就是清掉。 */
  setMood(ownerId: string, date: string, mood?: Mood): Promise<void>
  setNote(ownerId: string, date: string, note: string): Promise<void>
  saveTask(ownerId: string, task: TaskDraft): Promise<void>
  /** 記下專注的時間：當天有同名的計劃就加在那一件，沒有就新增一件完成的。 */
  addFocus(date: string, name: string, minutes: number): Promise<void>
  removeTask(id: string): Promise<void>
  toggleTask(id: string): Promise<void>
  /** 改自己的經期標記，回傳影響到的那一段。 */
  setPeriod(date: string, change: PeriodChange): Promise<Run>
  cycle(): Promise<CycleReport>
  setCycle(setting: CycleSetting): Promise<void>
}
