import type { ShareCard } from '@/core/feature'
import type { ChatContact, ChatMessage, ChatThread, ContactPatch, NewMessage } from '../types'

export interface ThreadDetail { contact: ChatContact; messages: ChatMessage[] }

/** 每次寫入後都會發 chat:changed，開著的畫面自己重讀。 */
export interface ChatRepo {
  /** 置頂在前，其他照最後一則的時間。 */
  listThreads(): Promise<ChatThread[]>
  getThread(id: string): Promise<ThreadDetail | undefined>
  /** 和這位角色最近的一段對話。 */
  latestWith(characterId: string): Promise<ThreadDetail | undefined>
  /** 開一段新對話，開場白當作他說的第一句。 */
  create(input: { characterId: string; greeting?: string }): Promise<string>
  update(id: string, patch: ContactPatch): Promise<void>
  /** 照現在存著的內容改，例如他在小本子上多寫一件。 */
  change(id: string, run: (contact: ChatContact) => ContactPatch): Promise<void>
  /** 只要對話的設定，不讀訊息。 */
  getContact(id: string): Promise<ChatContact | undefined>
  /** 換成另一個身分繼續聊。還沒開始聊時，開場白裡叫你的名字也跟著改。 */
  switchMe(id: string, personaId: string): Promise<void>
  /** 拉黑或解除一位角色，和他的每段對話一起改。有變才發 chat:blocked。 */
  setBlocked(characterId: string, on: boolean): Promise<void>
  remove(id: string): Promise<void>
  /** 刪掉和這位角色的所有對話。 */
  removeWith(characterId: string): Promise<void>
  clear(id: string): Promise<void>
  /** replace：同時拿掉的舊訊息（重新生成用）；unread：不在畫面上時要加的未讀數。 */
  add(id: string, messages: NewMessage[], options?: { replace?: string[]; unread?: number }): Promise<ChatMessage[]>
  /** 從別的功能把一樣東西帶去給他看：接著最近那段，沒聊過就開新的。回傳對話 id。 */
  shareTo(characterId: string, card: ShareCard): Promise<string>
  /** 還沒開始聊時換一句開場白。 */
  setGreeting(id: string, greeting: string): Promise<void>
  editMessage(id: string, messageId: string, text: string): Promise<void>
  removeMessages(id: string, messageIds: string[]): Promise<void>
  markRead(id: string): Promise<void>
}
