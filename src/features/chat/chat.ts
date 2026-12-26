// 聊天自己提供給角色的能力：改自己的狀態、重新想你們的關係、在小本子上記事。
import { loadRepo, type ChatExtension } from '@/core/feature'
import { newId } from '@/core/storage'
import type { ChatRepo } from './data/repo'
import { nextBond, nextNotes } from './logic/bond'

const repo = (): Promise<ChatRepo> => loadRepo<ChatRepo>('chat')

export const chat: ChatExtension = {
  actions: [
    {
      tag: 'status', label: 'chat.links.status', short: 'chat.links.statusShort', icon: 'bolt', guide: 'chat.links.statusGuide', defaultOn: true,
      run: async (text, { chatId }) => (await repo()).update(chatId, { status: text.split('\n')[0].slice(0, 30) }),
    },
    {
      tag: 'bond', label: 'chat.links.bond', short: 'chat.links.bondShort', icon: 'heart', guide: 'chat.links.bondGuide', defaultOn: true,
      run: async (text, { chatId }) => (await repo()).change(chatId, ({ bond }) => ({ bond: nextBond(bond, text) })),
    },
    {
      tag: 'plan', label: 'chat.links.plan', short: 'chat.links.planShort', icon: 'checklist', guide: 'chat.links.planGuide', defaultOn: true,
      run: async (text, { chatId }) => (await repo()).change(chatId, ({ notes }) => ({ notes: nextNotes(notes, text, 'him', newId) })),
    },
  ],
}
