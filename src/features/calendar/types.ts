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

export interface Task {
  id: string
  name: string
  duration: string
  done: boolean
  comments: number
}

export interface DayRecord {
  day: number
  mood?: Mood
  phase: Phase
  note?: string
  tasks: Task[]
}

export interface MonthData {
  ownerId: string
  year: number
  /** 1–12 */
  month: number
  days: DayRecord[]
  forecast?: { start: number; end: number }
}

export interface DayPlan {
  date: string
  mood?: Mood
  weather: string
  tasks: Task[]
}
