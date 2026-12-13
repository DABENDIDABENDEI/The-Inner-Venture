export interface SmsThread {
  id: string
  name: string
  preview: string
  /** ISO 時間 */
  at: string
  unread: number
  avatarSeed: number
  blocked: boolean
  /** 被拉黑時攔下的訊息數 */
  held?: number
}

export interface SmsMessage {
  id: string
  from: 'me' | 'them'
  text: string
  at: string
}

export interface SmsProfile {
  motto: string
  avatarSeed: number
}
