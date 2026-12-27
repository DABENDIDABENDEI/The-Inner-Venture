// 聊天自己讓角色知道的事：今天是你們的第幾天。還有他能做的：改自己的狀態、重新想你們的關係、在小本子上記事。
import { loadRepo, type ChatExtension } from '@/core/feature'
import { newId } from '@/core/storage'
import { wording } from '@/core/wording'
import type { ChatRepo } from './data/repo'
import { nextBond, nextNotes } from './logic/bond'
import { dayCount, nextMark, sinceOf } from './logic/days'

const repo = (): Promise<ChatRepo> => loadRepo<ChatRepo>('chat')

export const chat: ChatExtension = {
  knows: [
    {
      id: 'days', label: 'chat.days.link', short: 'chat.days.linkShort', icon: 'calendar', defaultOn: true,
      build: async ({ chatId, userName: user }) => {
        const thread = await (await repo()).getThread(chatId)
        const since = thread && sinceOf(thread.contact, thread.messages)
        if (!since) return ''
        const n = dayCount(since)
        return wording(nextMark(n).left ? 'chat.days.know' : 'chat.days.knowMark', { user, n })
      },
    },
  ],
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
