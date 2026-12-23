import type { PomoChatLine, PomoSession, PomoToday } from '../types'

export interface PomodoroRepo {
  getSession(): Promise<PomoSession>
  getToday(): Promise<PomoToday>
  listChat(): Promise<PomoChatLine[]>
  sendChat(text: string, from?: PomoChatLine['from']): Promise<PomoChatLine>
}
