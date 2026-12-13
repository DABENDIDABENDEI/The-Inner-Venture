import type { ChatContact, ChatMessage, ChatThread } from '../types'

export interface ChatRepo {
  listThreads(): Promise<ChatThread[]>
  getThread(id: string): Promise<{ contact: ChatContact; messages: ChatMessage[] } | undefined>
  send(id: string, text: string): Promise<ChatMessage>
  /** 等他回覆（真實版會叫 AI；假資料版從幾句話裡挑一句）。 */
  awaitReply(id: string): Promise<ChatMessage>
  markRead(id: string): Promise<void>
}
