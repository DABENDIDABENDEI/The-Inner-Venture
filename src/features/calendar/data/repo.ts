import type { Body } from '../logic/body'
import type { CycleSetting, Run } from '../logic/cycle'
import type { Reminder } from '../logic/remind'
import type { CycleReport, DayPlan, MonthData, Mood, NewRemark, Owner, PeriodChange, Remark, Task, TaskDraft } from '../types'

/** 日曆的資料介面。畫面只透過它拿資料。日期一律是 YYYY-MM-DD。 */
export interface CalendarRepo {
  listOwners(): Promise<Owner[]>
  getMonth(ownerId: string, year: number, month: number): Promise<MonthData>
  getDayPlan(ownerId: string, date: string): Promise<DayPlan>
  /** 不給 mood 就是清掉。 */
  setMood(ownerId: string, date: string, mood?: Mood): Promise<void>
  setNote(ownerId: string, date: string, note: string): Promise<void>
  /** 自己的計劃，從哪一天起幾天內的，早的在前面。重複的只給今天起最近的那一次。 */
  upcoming(from: string, days: number): Promise<Task[]>
  saveTask(ownerId: string, task: TaskDraft): Promise<void>
  /** 記下專注的時間：id 是選好的計劃；沒選時當天有同名的就加在那一件，沒有就新增一件完成的。 */
  addFocus(date: string, name: string, minutes: number, id?: string): Promise<void>
  /** 重複的計劃給 date 只刪掉那一天，不給就整個刪掉。 */
  removeTask(id: string, date?: string): Promise<void>
  /** by：角色幫你標的，寫他的名字。 */
  toggleTask(id: string, date?: string, by?: string): Promise<void>
  addRemarks(list: NewRemark[]): Promise<Remark[]>
  removeRemark(id: string): Promise<void>
  /** 打開看過這件計劃的留言了。 */
  readRemarks(planId: string, date: string): Promise<void>
  /** 改自己的經期標記，回傳影響到的那一段。 */
  setPeriod(date: string, change: PeriodChange): Promise<Run>
  setBody(date: string, body: Body): Promise<void>
  cycle(): Promise<CycleReport>
  setCycle(setting: CycleSetting): Promise<void>
  /** from 之後到 to 為止該提醒的事。 */
  reminders(from: number, to: number): Promise<Reminder[]>
}
