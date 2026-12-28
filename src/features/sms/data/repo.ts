import type { NewSms, SmsDetail, SmsThread } from '../types'

/** id 是角色 id，或通知號碼（senders.ts）。每次寫入後都會發 sms:changed，開著的畫面自己重讀。 */
export interface SmsRepo {
  listThreads(): Promise<SmsThread[]>
  /** 還沒傳過短信的角色也拿得到，是空的一段；沒有這位角色才是 undefined。 */
  getThread(id: string): Promise<SmsDetail | undefined>
  /** 對方發來時：拉黑中就攔下，不算未讀；away 是你沒在看，要加未讀；alone 是角色主動發的。replace：同時拿掉的舊短信（重新回覆用）。 */
  add(id: string, messages: NewSms[], options?: { replace?: string[]; away?: boolean; alone?: boolean }): Promise<SmsThread>
  removeMessages(id: string, ids: string[]): Promise<void>
  markRead(id: string): Promise<void>
  markAllRead(): Promise<void>
  setBlocked(id: string, on: boolean): Promise<void>
  setEvery(id: string, hours: number): Promise<void>
  /** 清空往來的短信，也不再主動發；拉黑會留著。 */
  clear(id: string): Promise<void>
  /** 刪掉角色卡時，連這個號碼一起刪。 */
  removeWith(characterId: string): Promise<void>
}
