import type { PomoChatLine, PomoRecord, PomoSession, PomoToday } from '../types'

export interface PomodoroRepo {
  getSession(): Promise<PomoSession>
  getToday(): Promise<PomoToday>
  /** 記下一段專注：和目前選的角色、目前的專注內容。at 是結束的時間。 */
  record(minutes: number, full: boolean, at: number): Promise<PomoRecord>
  /** 新的在前面。 */
  listRecords(): Promise<PomoRecord[]>
  removeRecord(id: string): Promise<void>
  listChat(companionId: string): Promise<PomoChatLine[]>
  sendChat(companionId: string, text: string, from?: PomoChatLine['from']): Promise<PomoChatLine>
}
