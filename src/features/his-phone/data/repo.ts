import type { HisAppData, HisAppId, LockInfo } from '../types'

export interface HisPhoneRepo {
  lock(): Promise<LockInfo>
  /** 密碼對不對；真的版本會讓 AI 決定他的密碼 */
  unlock(code: string): Promise<boolean>
  app<K extends HisAppId>(id: K): Promise<HisAppData[K]>
}
