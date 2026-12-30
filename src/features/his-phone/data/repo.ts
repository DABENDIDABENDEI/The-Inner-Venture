import type { HisAppData, HisAppId, Lock, LockInfo, PhoneContents, PhoneNews } from '../types'

/** 每位角色一支手機。「有沒有改到」的都回傳 boolean：和原本一樣就是 false。 */
export interface HisPhoneRepo {
  lock(characterId: string): Promise<LockInfo>
  unlock(characterId: string, code: string): Promise<boolean>
  /** 換密碼；不給就是取消密碼。 */
  setLock(characterId: string, lock?: Lock): Promise<boolean>
  app<K extends HisAppId>(characterId: string, id: K): Promise<HisAppData[K]>
  /** 不含和你的聊天。 */
  contents(characterId: string): Promise<PhoneContents>
  addMemo(characterId: string, title: string, body: string): Promise<boolean>
  addShot(characterId: string, what: string, note?: string): Promise<boolean>
  /** 放進一批新內容；已經有的略過。 */
  fill(characterId: string, news: PhoneNews, now?: number): Promise<void>
  setEvery(characterId: string, hours: number): Promise<void>
  /** 你解鎖了他的手機／打開了裡面的一個 App。 */
  opened(characterId: string): Promise<void>
  looked(characterId: string, id: HisAppId): Promise<void>
  /** 刪掉所有內容和密碼，之後可以重新產生。和你的聊天不受影響。 */
  clear(characterId: string): Promise<void>
}
