// 成員在群裡能做的：拍一拍、改群名、改群暱稱。私聊裡也能拍一拍你。
import { loadRepo, type ChatAction, type ChatLinkContext } from '@/core/feature'
import { wording } from '@/core/wording'
import type { ChatRepo } from '../data/repo'
import type { ChatContact } from '../types'
import { findMember, whoIs } from './group'
import { scriptOf } from './script'

const repo = (): Promise<ChatRepo> => loadRepo<ChatRepo>('chat')
const clean = (text: string, max: number): string => text.split('\n')[0].replace(/^[「『"'《]+|[」』"'》。]+$/g, '').trim().slice(0, max)

/** 「小林 的腦袋」：先寫拍誰，後面是拍哪裡。沒寫清楚是誰，就是拍你。 */
export function readPoke(text: string, contact: Pick<ChatContact, 'members'> | undefined, user: string): { to: string; text: string } {
  const line = clean(text, 40)
  const members = contact?.members ?? []
  const names = [...members.flatMap((m) => [m.nick, m.name].filter(Boolean).map((name) => ({ id: m.id, name: name! }))), { id: 'me', name: user }].sort((a, b) => b.name.length - a.name.length)
  const hit = names.find(({ name }) => name && line.startsWith(name))
  const rest = (hit ? line.slice(hit.name.length) : members.length ? '' : line).trim()
  return { to: hit?.id ?? 'me', text: rest.startsWith('的') ? rest.slice(0, 13) : '' }
}

export const groupActs: ChatAction[] = [
  {
    tag: 'poke', label: 'chat.links.poke', short: 'chat.links.pokeShort', icon: 'hand', guide: 'chat.links.pokeGuide', defaultOn: true, group: 'also',
    run: async (text, { chatId, characterId, userName, post }) => {
      const { to, text: where } = readPoke(text, await (await repo()).getContact(chatId), userName)
      post?.({ event: { kind: 'poke', by: characterId, to, ...(where ? { text: where } : {}) } })
      return false
    },
  },
  {
    tag: 'groupname', label: 'chat.links.groupName', short: 'chat.links.groupNameShort', icon: 'edit', guide: 'chat.links.groupNameGuide', defaultOn: true, group: 'only',
    run: async (text, { chatId, characterId, post }) => {
      const name = clean(text, 20)
      const now = await (await repo()).getContact(chatId)
      if (!name || !now?.members || now.nickname === name) return false
      await (await repo()).update(chatId, { nickname: name })
      post?.({ event: { kind: 'rename', by: characterId, text: name } })
      return false
    },
  },
  {
    tag: 'nick', label: 'chat.links.nick', short: 'chat.links.nickShort', icon: 'user', guide: 'chat.links.nickGuide', defaultOn: true, group: 'only',
    run: async (text, { chatId, characterId, post }) => {
      const contact = await (await repo()).getContact(chatId)
      // 「小林：愛哭鬼」是改別人的，只寫一個名字是改自己的。
      const [, who, other] = /^\s*([^：:\n]{1,20})[：:]\s*(.+)$/.exec(text) ?? []
      const target = who ? findMember(contact?.members ?? [], who) : whoIs(contact, characterId)
      const nick = clean(target && who ? other : text, 12)
      if (!target || !nick || target.nick === nick) return false
      await (await repo()).setMember(chatId, target.id, { nick })
      post?.({ event: { kind: 'nick', by: characterId, to: target.id, text: nick } })
      return false
    },
  },
]

const DAYS = 3 * 86_400_000
const RECENT = 10
const CLIP = 100
/** 私聊時他也記得群裡最近聊了什麼。關掉「和私聊互通」的群不說。 */
export async function groupTalk({ characterId, userName: user, charName: char }: ChatLinkContext): Promise<string> {
  if (!characterId) return ''
  const groups = await (await repo()).groupsWith(characterId)
  const parts = groups.filter((g) => g.contact.recall !== false).slice(0, 2).flatMap(({ contact, messages }) => {
    const lines = scriptOf(contact, messages.filter((m) => Date.now() - m.at < DAYS).slice(-RECENT), { user, char }).map((l) => l.replace(/\s+/g, ' ').slice(0, CLIP))
    return lines.length ? [`${wording('chat.group.know', { group: contact.name })}\n${lines.join('\n')}`] : []
  })
  return parts.join('\n')
}
