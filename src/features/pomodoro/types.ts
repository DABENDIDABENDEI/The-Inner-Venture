export interface PomoSession {
  /** 一起專注的人，跟著主要的他。沒有角色卡時 id 是空的。 */
  companion: { id: string; name: string; avatarSeed: number; avatarId?: string }
  self: { avatarSeed: number }
  /** 和角色一起專注的累計分鐘數 */
  togetherMinutes: number
  round: number
  task: string
  focusSeconds: number
  breakSeconds: number
  /** 白噪音名稱的語言檔 key */
  noise: 'rain' | 'waves' | 'fire'
}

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
