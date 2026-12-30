// Agent 模式的聊天工具：找以前聊過的。上下文放不下的舊記錄，他也找得回來。
import { loadRepo, type ToolDef } from '@/core/feature'
import { formatDateTime, i18n } from '@/core/i18n'
import { callMember } from '@/core/prompt'
import type { ChatRepo, ThreadDetail } from './data/repo'
import { whoIs } from './logic/group'
import { searchTalk } from './logic/searchTalk'
import type { ChatMessage } from './types'

const t = (key: string, args: Record<string, unknown> = {}): string => i18n.global.t(`chat.agentTools.${key}`, args)
/** 這位角色和你的所有對話；群聊只找這個群，私下說過的不拿到群裡。 */
async function threadsFor(chatId: string): Promise<ThreadDetail[]> {
  const repo = await loadRepo<ChatRepo>('chat')
  const here = await repo.getThread(chatId)
  if (!here) return []
  const ids = here.contact.characterId ? (await repo.listThreads()).filter(({ contact: c }) => c.id !== chatId && c.characterId === here.contact.characterId && c.personaId === here.contact.personaId).map(({ contact }) => contact.id) : []
  return [here, ...(await Promise.all(ids.map((id) => repo.getThread(id)))).filter((x): x is ThreadDetail => !!x)]
}

export const tools: ToolDef[] = [{
  name: 'chat_find', label: 'chat.agentTools.find', icon: 'chat', guide: 'chat.agentTools.findGuide', kind: 'read', input: ['word'], defaultPermission: 'allow',
  run: async ({ word }, { chatId, charName, userName }) => {
    const threads = await threadsFor(chatId)
    const all = threads.flatMap(({ contact, messages }) => searchTalk(messages, word).map((part) => ({ part, name: (m: ChatMessage) => (m.from === 'me' ? userName : callMember(whoIs(contact, m.who)) || charName) })))
      .sort((a, b) => b.part[0].at - a.part[0].at).slice(0, 6)
    const text = all.map(({ part, name }) => [formatDateTime(new Date(part[0].at)), ...part.map((m) => `${name(m)}：${m.text}`)].join('\n'))
    return { text: text.join('\n\n'), brief: t('brief', { word, n: all.length }) }
  },
}]
