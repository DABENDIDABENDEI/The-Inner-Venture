export const NOISES = ['rain', 'waves', 'fire'] as const
export type Noise = (typeof NOISES)[number]

/** 專注設定。時長的單位是分鐘。 */
export interface PomoOptions {
  task: string
  /** 這次專注的是日曆裡哪一件計劃；只算那一天。 */
  plan?: { id: string; date: string }
  focus: number
  rest: number
  /** 每走完幾輪休息久一點；0 是不用。 */
  every: number
  long: number
  /** 時間到了自動開始下一段。 */
  auto: boolean
  noise: Noise
  /** 專注時放的歌單。 */
  music?: { id: string; name: string }
}
/** 可以自己填的範圍。 */
export const LIMITS = { focus: [1, 180], rest: [1, 60], long: [1, 90], every: [2, 12] } as const

/** 日曆裡的一件計劃，只拿番茄鐘用得到的。 */
export interface Plan { id: string; name: string; time?: string; end?: string; done: boolean; focus?: number }

export interface PomoSession {
  /** 一起專注的人，點他的頭像可以換。沒有角色卡時 id 是空的。 */
  companion: { id: string; name: string; avatarSeed: number; avatarId?: string }
  /** 他認識的那個你。 */
  self: { avatarSeed: number; avatarId?: string }
  /** 和角色一起專注的累計分鐘數 */
  togetherMinutes: number
  /** 今天的第幾輪 */
  round: number
}

/** 專注過的一段。full：整輪走完；沒走完就按結束的只算時間，不算一輪。 */
export interface PomoRecord { id: string; at: number; minutes: number; full: boolean; task: string; characterId?: string; name?: string }

export interface PomoChatLine {
  id: string
  from: 'me' | 'them'
  text: string
  time: string
}

export interface PomoToday {
  done: number
  minutes: number
}
