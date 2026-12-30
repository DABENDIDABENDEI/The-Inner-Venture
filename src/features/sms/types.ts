/** 一段短信。每位角色一個號碼，所以 id 就是角色 id；通知號碼的 id 看 data/senders.ts。名字和頭像讀出時才換上。 */
export interface SmsThread {
  id: string
  name: string
  seed: number
  avatarId?: string
  /** 通知號碼的圖示。有這個就是通知，只能看不能回。 */
  notice?: string
  /** 發通知的功能，可以直接前往；baby機 自己的沒有。 */
  app?: string
  /** 最後一則的內容；還沒傳過是空字串。 */
  last: string
  at: number
  unread: number
  /** 拉黑的時間；沒拉黑就沒有。 */
  blockedAt?: number
  /** 拉黑以後攔下幾則。 */
  held: number
  /** 超過幾小時沒有往來，角色就主動發；0 是不發，沒選過就看有沒有在對話裡被拉黑（logic/nudge.ts）。 */
  every?: number
  /** 你沒回之前，角色已經主動發了幾次。 */
  alone: number
}

export interface SmsMessage {
  id: string
  /** event：中間的一行小字。text 是 blocked、unblocked（這個號碼）或 shut、opened（對話那邊拉黑、解除）。 */
  from: 'me' | 'them' | 'event'
  text: string
  at: number
  state?: 'sent' | 'read'
  /** 同一次回覆的幾則共用一個。 */
  turn?: string
  /** 順便幫你做的事，例如更新日曆。 */
  did?: string[]
  /** 拉黑期間發來、被攔下的。 */
  held?: boolean
  /** 範例，不是真的說過的話。 */
  sample?: boolean
}
export type NewSms = Pick<SmsMessage, 'from' | 'text' | 'did'>
export interface SmsDetail { thread: SmsThread; messages: SmsMessage[] }
