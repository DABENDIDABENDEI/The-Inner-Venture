import type { HisAppData, HisAppId, LockInfo } from '../types'

/** 每位角色一支手機。 */
export interface HisPhoneRepo {
  lock(characterId: string): Promise<LockInfo>
  /** 密碼對不對；真的版本會讓 AI 決定他的密碼 */
  unlock(characterId: string, code: string): Promise<boolean>
  addMemo(characterId: string, title: string, body: string): Promise<void>
  app<K extends HisAppId>(characterId: string, id: K): Promise<HisAppData[K]>
}
