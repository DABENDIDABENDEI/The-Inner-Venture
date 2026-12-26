// 聊天自己提供給角色的能力：改自己的狀態。
import { loadRepo, type ChatExtension } from '@/core/feature'
import type { ChatRepo } from './data/repo'

export const chat: ChatExtension = {
  actions: [{
    tag: 'status', label: 'chat.links.status', short: 'chat.links.statusShort', icon: 'bolt', guide: 'chat.links.statusGuide', defaultOn: true,
    run: async (text, { chatId }) => (await loadRepo<ChatRepo>('chat')).update(chatId, { status: text.split('\n')[0].slice(0, 30) }),
  }],
}
