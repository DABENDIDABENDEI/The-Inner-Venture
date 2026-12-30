// 你和他真的有過的事：和你的那段對話、你們都在的群聊、鎖屏的通知、你傳給他的照片、小本子和認識多久，從聊天來；你們之間的紅包、轉帳和禮物，從錢包來。
import { isUsable, loadRepo, type ShareCard, type TalkCall } from '@/core/feature'
import { callMe, meFor, type Me } from '@/core/identity'
import { cardTag } from '@/core/links'
import { lineText } from '../logic/lines'
import type { AlbumShot, ChatLine, ChatLog, Face, HisMoney, KeptLine, Notice, OurNote, PhoneCall } from '../types'

interface Line { id: string; from: 'me' | 'them'; who?: string; text: string; at: number; imageId?: string; sticker?: { name: string }; voice?: unknown; share?: ShareCard; call?: TalkCall; stars?: { by: string; at: number }[] }
interface Contact { since?: number; notes?: OurNote[] }
interface Talk { lines: Line[]; contact?: Contact; me?: Me }
interface Person { id: string; name: string; nick?: string; muted?: boolean; seed: number; avatarId?: string }
interface Group { contact: { id: string; name: string; seed: number; avatarId?: string; personaId?: string; members?: Person[]; left?: Person[] }; messages: Line[] }
interface Chat {
  latestWith(id: string): Promise<{ messages: Line[]; contact: Contact } | undefined>
  groupsWith(id: string): Promise<Group[]>
}
/** 和你的那段對話。 */
export const OURS = 'us'
const FACE = 4
const LINES = 30
const GROUPS = 4
const faceOf = (me?: Me): Face => ({ name: callMe(me), seed: me?.seed ?? FACE, avatarId: me?.avatarId })

async function talk(characterId: string): Promise<Talk> {
  if (!isUsable('chat')) return { lines: [] }
  const [found, me] = await Promise.all([(await loadRepo<Chat>('chat')).latestWith(characterId), meFor({ characterId })])
  return { lines: found?.messages ?? [], contact: found?.contact, me }
}

/** 一則訊息在他手機裡的樣子。拍一拍、改群名這些不是說話的不列。 */
function shown(m: Line): Omit<ChatLine, 'from'> | undefined {
  if (m.sticker) return { text: `[${m.sticker.name || '…'}]` }
  if (m.imageId) return { kind: 'photo', assetId: m.imageId, text: m.text }
  if (m.voice) return { kind: 'voice', text: m.text }
  if (m.call) return m.call.state === 'cancelled' ? undefined : { kind: 'call', text: '' }
  if (m.share?.view) return { text: cardTag(m.share), icon: m.share.icon }
  if (m.share) return { kind: 'card', text: m.share.title }
  return m.text ? { text: m.text } : undefined
}
const linesOf = (messages: Line[], side: (m: Line) => Pick<ChatLine, 'from' | 'by'>): ChatLine[] =>
  messages.flatMap((m) => { const l = shown(m); return l ? [{ ...side(m), ...l }] : [] }).slice(-LINES)

/** empty：還沒說過話也要有這一段（他打了草稿時）。 */
export async function ourChat(characterId: string, empty = false): Promise<ChatLog | undefined> {
  const { lines: all, me } = await talk(characterId)
  const lines = linesOf(all, (m) => ({ from: m.from === 'them' ? 'him' : 'them' }))
  if (!lines.length && !empty) return
  return { id: OURS, ...faceOf(me), at: all.at(-1)?.at ?? 0, lines }
}
/** 你們都在的群聊，最近說過話的在前。 */
export async function ourGroups(characterId: string): Promise<ChatLog[]> {
  if (!isUsable('chat')) return []
  const found = await (await loadRepo<Chat>('chat')).groupsWith(characterId)
  return Promise.all(found.filter((g) => g.messages.length).slice(0, GROUPS).map(async ({ contact: { id, name, seed, avatarId, members = [], left = [], personaId }, messages }) => {
    const me = faceOf(await meFor({ personaId }))
    const by = (m: Line): Face => {
      const who = m.from === 'me' ? undefined : [...members, ...left].find((x) => x.id === m.who)
      return who ? { name: who.nick || who.name, seed: who.seed, avatarId: who.avatarId } : me
    }
    const lines = linesOf(messages, (m) => (m.from === 'them' && m.who === characterId ? { from: 'him' } : { from: 'them', by: by(m) }))
    return { id, name, seed, avatarId, at: messages.at(-1)!.at, lines, group: true, muted: members.find((x) => x.id === characterId)?.muted }
  }))
}
/** 他收藏的你說過的話，最近收藏的在前。 */
export async function ourKept(characterId: string): Promise<KeptLine[]> {
  if (!isUsable('chat')) return []
  const groups = await (await loadRepo<Chat>('chat')).groupsWith(characterId)
  const starred = (messages: Line[], group?: string): (KeptLine & { on: number })[] => messages.flatMap((m) => {
    const on = m.stars?.find((s) => s.by === characterId)?.at
    const l = on && shown(m)
    return l ? [{ text: lineText({ from: 'them', ...l }), at: m.at, on, ...(group ? { group } : {}) }] : []
  })
  return [...starred((await talk(characterId)).lines), ...groups.flatMap((g) => starred(g.messages, g.contact.name))]
    .sort((a, b) => b.on - a.on).map(({ text, at, group }) => ({ text, at, ...(group ? { group } : {}) }))
}
/** 用他的手機在群裡說一句：真的寫進那個群聊。 */
export async function sayInGroup(characterId: string, chatId: string, text: string): Promise<void> {
  await (await loadRepo<{ add(id: string, messages: { from: 'them'; who: string; text: string }[]): Promise<unknown> }>('chat')).add(chatId, [{ from: 'them', who: characterId, text }])
}

/** 鎖屏的通知：你最近傳的那句，和群裡別人的最後一句。 */
export async function noticesFrom(characterId: string): Promise<Notice[]> {
  const [{ lines, me }, groups] = await Promise.all([talk(characterId), ourGroups(characterId)])
  const last = lines.filter((m) => m.from === 'me' && shown(m)).at(-1)
  const mine: Notice[] = last ? [{ id: last.id, app: 'chats', item: OURS, from: callMe(me), seed: me?.seed ?? FACE, avatarId: me?.avatarId, text: lineText({ from: 'them', ...shown(last)! }), at: last.at }] : []
  const said = groups.flatMap((g): Notice[] => { const l = g.lines.at(-1); return l?.by ? [{ id: g.id, app: 'chats', item: g.id, from: g.name, seed: g.seed, avatarId: g.avatarId, text: lineText(l), at: g.at }] : [] })
  return [...mine, ...said]
}
export async function yourPhotos(characterId: string): Promise<AlbumShot[]> {
  const { lines } = await talk(characterId)
  return lines.flatMap((m) => (m.from === 'me' && m.imageId && !m.sticker ? [{ id: `us-${m.id}`, what: '', at: m.at, assetId: m.imageId }] : [])).slice(-30)
}
export const ourNotes = async (characterId: string): Promise<OurNote[]> => (await talk(characterId)).contact?.notes ?? []
/** 你們的通話。取消的那幾通他不會知道。 */
export async function ourCalls(characterId: string): Promise<PhoneCall[]> {
  const { lines, me } = await talk(characterId)
  return lines.flatMap(({ id, from, at, call }) => (!call || call.state === 'cancelled' ? [] : [{ id: `us-${id}`, name: callMe(me), at: call.at ?? at, seconds: call.state === 'done' ? call.seconds ?? 0 : 0, out: from === 'them', ours: true }])).slice(-20)
}
/** 從哪天開始算陪伴。 */
export async function sinceDay(characterId: string): Promise<number | undefined> {
  const { contact, lines } = await talk(characterId)
  return contact?.since ?? lines[0]?.at
}

interface Wallet { hisSide(id: string): Promise<HisMoney>; tally(id: string, cents: number | undefined, spent: number): Promise<void> }
/** 你們之間的紅包、轉帳，你送他的禮物，和他的餘額。 */
export const ourMoney = async (characterId: string): Promise<HisMoney> => (isUsable('wallet') ? (await loadRepo<Wallet>('wallet')).hisSide(characterId) : { bills: [], gifts: [] })
/** 手機裡多了幾筆開銷，錢包的餘額也跟著變。balance、spent 都是元。 */
export async function settle(characterId: string, balance: number | undefined, spent: number): Promise<void> {
  if (isUsable('wallet')) await (await loadRepo<Wallet>('wallet')).tally(characterId, balance === undefined ? undefined : Math.round(balance * 100), Math.round(spent * 100))
}
