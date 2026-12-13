import type { SmsMessage, SmsProfile, SmsThread } from '../types'

export interface SmsRepo {
  getProfile(): Promise<SmsProfile>
  listThreads(): Promise<SmsThread[]>
  getMessages(threadId: string): Promise<{ thread: SmsThread; messages: SmsMessage[] }>
  markRead(threadId: string): Promise<void>
  markAllRead(): Promise<void>
  unblock(threadId: string): Promise<void>
}
