// 聊天記錄寫成一行一句「名字：內容」，整理記憶、想回覆建議、在別的地方提起時用。
import { callMember, historyLine } from '@/core/prompt'
import type { ChatContact, ChatMessage } from '../types'
import { whoIs } from './group'

export function scriptOf(contact: ChatContact, messages: ChatMessage[], { user, char }: { user: string; char: string }): string[] {
  const nameOf = (id?: string): string => (id === 'me' ? user : contact.members ? callMember(whoIs(contact, id)) : char)
  return messages.flatMap((m) => {
    const { content } = historyLine(m, nameOf)
    if (!content) return []
    return [m.event || m.call ? content : `${m.from === 'me' ? user : nameOf(m.who)}：${content}`]
  })
}
