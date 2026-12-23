import type { PomoChatLine, PomoSession, PomoToday } from '../types'

export interface PomodoroRepo {
  getSession(): Promise<PomoSession>
  getToday(): Promise<PomoToday>
  listChat(companionId: string): Promise<PomoChatLine[]>
  sendChat(companionId: string, text: string, from?: PomoChatLine['from']): Promise<PomoChatLine>
}
