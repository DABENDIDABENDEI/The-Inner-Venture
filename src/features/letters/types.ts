import type { Sheet, Sticker } from '@/core/paper'

export const ENVELOPES = ['cream', 'sky', 'blush', 'sage', 'kraft'] as const
export type Envelope = (typeof ENVELOPES)[number]

/** from、to：'me' 或角色 id；兩個都是 me 就是寫給未來的自己。arriveAt 到了才 delivered，收信的人才看得到內容。 */
export interface Letter {
  id: string
  from: string
  to: string
  title: string
  body: string
  sheet: Sheet
  envelope: Envelope
  stamp: Sticker
  writtenAt: number
  arriveAt: number
  delivered?: boolean
  openedAt?: number
  /** 他寫的：信送到時在聊天裡說的話。 */
  say?: string
  /** 回哪一封。 */
  replyTo?: string
  /** 寫給他的：他什麼時候回信；回了以後拿掉。 */
  replyAt?: number
  sample?: boolean
  /** 送到一天你還沒打開，他已經問過一次。 */
  asked?: boolean
}
export type LetterDraft = Pick<Letter, 'to' | 'title' | 'body' | 'sheet' | 'envelope' | 'stamp'>
export type NewLetter = Omit<Letter, 'id' | 'writtenAt' | 'delivered' | 'openedAt'>
/** 他寫好的一封。hours：他想讓信多久以後到。 */
export interface HisLetter { title: string; body: string; sheet: Sheet; envelope: Envelope; stamp: Sticker; say: string; hours?: number }
