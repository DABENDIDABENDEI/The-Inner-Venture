import type { CycleSetting, CycleStatus, Run } from './logic/cycle'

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

/** date 是 YYYY-MM-DD，time 是 HH:MM；沒填時間就是整天。 */
export interface Task {
  id: string
  ownerId: string
  date: string
  name: string
  time?: string
  note?: string
  done: boolean
  createdAt: number
  /** 番茄鐘專注了幾分鐘 */
  focus?: number
}
/** 沒有 id 就是新增。 */
export type TaskDraft = Pick<Task, 'date' | 'name' | 'time' | 'note'> & { id?: string }

export interface DayRecord {
  day: number
  mood?: Mood
  phase: Phase
  /** 這一天可以設成這次經期的最後一天（之後還有標記）。 */
  canEnd?: boolean
  note?: string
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
  tasks: Task[]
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
}
