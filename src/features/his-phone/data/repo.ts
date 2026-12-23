import type { HisAppData, HisAppId, LockInfo } from '../types'

/** 看的是「主要的他」的手機。 */
export interface HisPhoneRepo {
  lock(): Promise<LockInfo>
  /** 密碼對不對；真的版本會讓 AI 決定他的密碼 */
  unlock(code: string): Promise<boolean>
  addMemo(characterId: string, title: string, body: string): Promise<void>
  app<K extends HisAppId>(id: K): Promise<HisAppData[K]>
}
