import type { Body, Sign } from './logic/body'
import type { CycleSetting, CycleStatus, Run } from './logic/cycle'
import type { Repeat } from './logic/repeat'

export type Mood = 'happy' | 'excited' | 'calm' | 'love' | 'tired' | 'sad' | 'angry'
/** 經期階段：只在「我的日曆」顯示 */
export type Phase = 'period' | 'predict' | 'fertile' | 'ovu' | 'luteal' | 'none'

export interface Owner {
  id: string
  /** 'self'＝使用者自己（顯示經期）、'char'＝角色 */
  kind: 'self' | 'char'
  name: string
  avatarSeed: number
  avatarId?: string
}

/** date 是 YYYY-MM-DD，time 是 HH:MM；沒填時間就是整天。end 是幾點結束，比 time 早就是隔天；有 time 才有。 */
export interface Task {
  id: string
  ownerId: string
  date: string
  name: string
  time?: string
  end?: string
  note?: string
  done: boolean
  createdAt: number
  /** 番茄鐘專注了幾分鐘；重複的照日期分開記在 focusOn。 */
  focus?: number
  focusOn?: Record<string, number>
  /** 不是先排好的，是專注完自動記上去的。舊資料沒寫，有 focus 的就是。 */
  log?: boolean
  /** 重複：date 是第一天，doneOn 是做完的日子，skip 是不要的日子。 */
  repeat?: Repeat
  doneOn?: string[]
  skip?: string[]
  /** 重複的計劃在某一天看到的那件才有：真正的第一天。 */
  since?: string
  /** 提前幾分鐘提醒；沒有就是不提醒。 */
  remind?: number
  /** 在聊天裡幫你加的那位角色。 */
  by?: string
}
/** 完成的計劃下面的一句留言。to：回的是誰；fresh：還沒打開看過。 */
export interface Remark {
  id: string
  planId: string
  date: string
  at: number
  text: string
  from: 'him' | 'me'
  characterId?: string
  name: string
  seed: number
  avatarId?: string
  to?: string
  fresh?: boolean
}
export type NewRemark = Omit<Remark, 'id' | 'at'>
/** 沒有 id 就是新增。 */
export type TaskDraft = Pick<Task, 'date' | 'name' | 'time' | 'end' | 'note' | 'repeat' | 'remind' | 'by'> & { id?: string }

export interface DayRecord {
  day: number
  mood?: Mood
  phase: Phase
  /** 這一天可以設成這次經期的最後一天（之後還有標記）。 */
  canEnd?: boolean
  note?: string
  body?: Body
  tasks: Task[]
}

export interface MonthData {
  ownerId: string
  year: number
  /** 1–12 */
  month: number
  days: DayRecord[]
  /** 只有自己的日曆才有。 */
  cycle?: CycleStatus
}

export interface DayPlan {
  date: string
  mood?: Mood
  note?: string
  body?: Body
  tasks: Task[]
  /** 這一天的計劃下面的留言，只有自己的日曆有。 */
  remarks: Remark[]
}

/** on 標記、off 取消、last 設成最後一天。 */
export type PeriodChange = 'on' | 'off' | 'last'

export interface CycleReport {
  setting: CycleSetting
  status: CycleStatus
  /** 推算用的平均週期和天數。 */
  cycle: number
  length: number
  /** 以前每一次，新的在前面；gap 是離上一次開始幾天。 */
  history: (Run & { gap?: number })[]
  /** 接下來的預測。 */
  predicted: Run[]
  /** 最近三個月常出現的症狀。 */
  common: { sign: Sign; days: number }[]
}
