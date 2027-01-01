// 群聊的成員：名字和頭像照角色卡換上、加人、移出、改暱稱、用名字找人。純函式。
import { joined } from '@/core/i18n'
import type { CharacterSummary } from '@/core/identity'
import { callMember } from '@/core/prompt'
import type { ChatContact, ChatMessage, Member } from '../types'

export const isGroup = (c?: Pick<ChatContact, 'members'>): boolean => !!c?.members
export const MOST = 12
/** 至少兩位才開得成群。 */
export const LEAST = 2

export const memberOf = ({ id, name, seed, avatarId }: CharacterSummary): Member => ({ id, name, seed, ...(avatarId ? { avatarId } : {}) })
const fresh = (m: Member, cards: CharacterSummary[]): Member => {
  const card = cards.find((c) => c.id === m.id)
  return card ? { ...m, ...memberOf(card), avatarId: card.avatarId } : m
}
/** 沒取群名時，用成員的名字。 */
export const groupName = (c: Pick<ChatContact, 'nickname' | 'members'>): string => c.nickname?.trim() || joined((c.members ?? []).map((m) => m.name))
export function resolveGroup(contact: ChatContact, cards: CharacterSummary[]): ChatContact {
  const members = (contact.members ?? []).map((m) => fresh(m, cards))
  return { ...contact, members, left: contact.left?.map((m) => fresh(m, cards)), name: groupName({ ...contact, members }), avatarId: contact.portraitId }
}

/** 這句話是誰說的；離開的人也找得到。 */
export const whoIs = (c: Pick<ChatContact, 'members' | 'left'> | undefined, id?: string): Member | undefined =>
  [...c?.members ?? [], ...c?.left ?? []].find((m) => m.id === id)

/** 換成這幾位成員。回傳誰進來、誰離開；沒變就是 undefined。留下來的人暱稱和禁言照舊，回來的人也是。 */
export function reseat(c: ChatContact, next: Member[]): { joined: Member[]; gone: Member[] } | undefined {
  const old = c.members ?? []
  const joined = next.filter((n) => !old.some((m) => m.id === n.id))
  const gone = old.filter((m) => !next.some((n) => n.id === m.id))
  if (!joined.length && !gone.length) return
  c.members = [...old.filter((m) => !gone.includes(m)), ...joined.map((n) => ({ ...c.left?.find((m) => m.id === n.id), ...n }))]
  c.left = [...(c.left ?? []).filter((m) => !joined.some((n) => n.id === m.id)), ...gone]
  return { joined, gone }
}

const plain = (s: string): string => s.replace(/[\s*_「」『』[\]【】()（）<>《》]/g, '').toLowerCase()
/** 用名字或群暱稱找人，多了空格、括號或星號也認得。 */
export function findMember(members: Member[], name: string): Member | undefined {
  const want = plain(name)
  return want ? members.find((m) => plain(m.name) === want || (!!m.nick && plain(m.nick) === want)) : undefined
}

/** @所有人 的幾種寫法。 */
const EVERYONE = /@\s*(?:所有人|全体成员|全體成員|全员|全員|all)/i
/** 你這句話叫了誰。 */
export function calledBy(text: string, members: Member[]): Member[] {
  if (!text.includes('@')) return []
  if (EVERYONE.test(text)) return members
  return members.filter((m) => [m.nick, m.name].some((n) => n && text.includes(`@${n}`)))
}
/** 成員最後一次說話之後，你說的那幾則。 */
const mine = (messages: ChatMessage[]): ChatMessage[] => messages.slice(messages.map((m) => m.from).lastIndexOf('them') + 1)
export const lastSaid = (messages: ChatMessage[]): string => mine(messages).map((m) => m.text).join('\n')
/** 設成「被 @ 才說」時，你最後說的那幾句有沒有叫到人。 */
export function shouldReply(c: Pick<ChatContact, 'members' | 'talk'>, messages: ChatMessage[]): boolean {
  if (!c.members) return true
  if (!c.members.some((m) => !m.muted)) return false
  if (c.talk !== 'called') return true
  return mine(messages).some((m) => m.event?.kind === 'poke') || calledBy(lastSaid(messages), c.members).some((x) => !x.muted)
}

/** 正在輸入 @ 的時候，@ 後面已經打了什麼；沒有在打就是 undefined。 */
export const mentionAt = (draft: string): string | undefined => /@([^\s@]{0,20})$/.exec(draft)?.[1]
export const mentionHits = (members: Member[], typed: string): Member[] => members.filter((m) => !typed || callMember(m).toLowerCase().includes(typed.toLowerCase()) || m.name.toLowerCase().includes(typed.toLowerCase()))
