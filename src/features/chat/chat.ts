// 聊天自己讓角色知道的事：今天是你們的第幾天。他名字下面現在寫著什麼。還有他能做的：改自己的狀態和心情、重新想你們的關係、在小本子上記事。
import { loadRepo, type ChatExtension } from '@/core/feature'
import { formatDateTime } from '@/core/i18n'
import { newId } from '@/core/storage'
import { wording } from '@/core/wording'
import type { ChatRepo } from './data/repo'
import { recentBlock } from './logic/block'
import { laterCalls, lineOf, planCall } from './logic/call/later'
import { nextBond, nextNotes } from './logic/bond'
import { dayCount, nextMark, sinceOf } from './logic/days'
import { groupActs, groupTalk } from './logic/groupActs'
import { inviteActs, myInvites } from './logic/inviteActs'
import { starAct, starredLines } from './logic/starAct'
import { nextMood } from './logic/statusBar'
import { stickerNames } from './logic/sticker'
import type { ChatContact, ContactPatch } from './types'

const repo = (): Promise<ChatRepo> => loadRepo<ChatRepo>('chat')
/** 除了時間以外都一樣，就是沒改。 */
const plain = (value: unknown): string => JSON.stringify(value, (key, x: unknown) => (key === 'at' ? undefined : x)) ?? ''
async function edit(chatId: string, next: (contact: ChatContact) => ContactPatch): Promise<void | false> {
  let changed = false
  await (await repo()).change(chatId, (contact) => {
    const patch = next(contact)
    changed = (Object.keys(patch) as (keyof ContactPatch)[]).some((key) => plain(patch[key]) !== plain(contact[key]))
    return changed ? patch : {}
  })
  if (!changed) return false
}

export const chat: ChatExtension = {
  knows: [
    {
      id: 'days', label: 'chat.days.link', short: 'chat.days.linkShort', icon: 'calendar', defaultOn: true, solo: true,
      build: async ({ chatId, userName: user }) => {
        const thread = await (await repo()).getThread(chatId)
        const since = thread && sinceOf(thread.contact, thread.messages)
        if (!since) return ''
        const n = dayCount(since)
        return wording(nextMark(n).left ? 'chat.days.know' : 'chat.days.knowMark', { user, n })
      },
    },
    {
      id: 'status', label: 'chat.status.title', short: 'chat.status.title', icon: 'bolt', defaultOn: true, solo: true,
      build: async ({ chatId }) => {
        const now = await (await repo()).getContact(chatId)
        const text = [now?.status, now?.mood?.name, now?.mood?.line].filter(Boolean).join(' / ')
        return text && now?.characterId ? wording('chat.status.know', { text }) : ''
      },
    },
    {
      id: 'block', label: 'chat.block.link', short: 'chat.block.linkShort', icon: 'block', defaultOn: true, solo: true,
      build: async ({ chatId, userName: user }) => {
        const contact = await (await repo()).getContact(chatId)
        const block = contact && recentBlock(contact)
        if (!block) return ''
        const time = formatDateTime(new Date(block.at))
        return block.until ? wording('chat.block.knowFreed', { user, time, when: formatDateTime(new Date(block.until)) }) : wording('chat.block.know', { user, time })
      },
    },
    { id: 'stars', label: 'chat.star.know', short: 'chat.star.title', icon: 'star', defaultOn: true, solo: true, build: starredLines },
    { id: 'groups', label: 'chat.links.groups', short: 'chat.links.groupsShort', icon: 'chat', defaultOn: true, solo: true, build: groupTalk },
  ],
  actions: [
    {
      tag: 'status', label: 'chat.links.status', short: 'chat.links.statusShort', icon: 'bolt', guide: 'chat.links.statusGuide', defaultOn: true,
      run: (text, { chatId }) => edit(chatId, () => ({ status: text.split('\n')[0].slice(0, 30) })),
    },
    {
      tag: 'mood', label: 'chat.links.mood', short: 'chat.links.moodShort', icon: 'smile', guide: 'chat.links.moodGuide', defaultOn: true,
      run: (text, { chatId }) => edit(chatId, ({ mood }) => ({ mood: nextMood(mood, text) })),
    },
    {
      tag: 'bond', label: 'chat.links.bond', short: 'chat.links.bondShort', icon: 'heart', guide: 'chat.links.bondGuide', defaultOn: true,
      run: (text, { chatId }) => edit(chatId, ({ bond }) => ({ bond: nextBond(bond, text) })),
    },
    {
      tag: 'plan', label: 'chat.links.plan', short: 'chat.links.planShort', icon: 'checklist', guide: 'chat.links.planGuide', defaultOn: true, group: 'also',
      run: (text, { chatId }) => edit(chatId, ({ notes }) => ({ notes: nextNotes(notes, text, 'him', newId) })),
    },
    starAct,
    // 引用、表情包和語音在讀回覆時就換成氣泡了，這裡只登記開關和說明。
    { tag: 'quote', label: 'chat.quote.link', short: 'chat.quote.title', icon: 'reply', guide: 'chat.quote.guide', groupGuide: 'chat.quote.guideGroup', defaultOn: true, group: 'also', run: async () => false },
    {
      tag: 'sticker', label: 'chat.sticker.link', short: 'chat.sticker.title', icon: 'smile', guide: 'chat.sticker.guide', defaultOn: true, group: 'also',
      state: async () => { const names = await stickerNames(); return names ? wording('chat.sticker.state', { names }) : wording('chat.sticker.none') },
      run: async () => false,
    },
    { tag: 'voice', label: 'chat.voice.link', short: 'chat.voice.title', icon: 'mic', guide: 'chat.voice.guide', defaultOn: true, group: 'also', run: async () => false },
    {
      tag: 'call', label: 'chat.call.link', short: 'chat.call.title', icon: 'call', guide: 'chat.call.guide', groupGuide: 'chat.call.guideGroup', defaultOn: true, group: 'also',
      run: async (text, { chatId, characterId }) => { void (await import('./logic/call/incoming')).ringSoon(chatId, text, characterId); return false },
    },
    {
      tag: 'calllater', label: 'chat.call.laterLink', short: 'chat.call.laterShort', icon: 'clock', guide: 'chat.call.laterGuide', defaultOn: true, group: 'never',
      state: async ({ chatId }) => { const list = laterCalls(chatId); return list.length ? wording('chat.call.laterState', { text: list.map(lineOf).join('；') }) : '' },
      run: async (text, { chatId }) => planCall(chatId, text),
    },
    ...inviteActs,
    ...groupActs,
  ],
  shares: [{ id: 'invite', label: 'chat.invite.title', icon: 'sparkle', list: myInvites }],
}
