// 你和他真的聊天記錄：他手機裡的那段對話、鎖屏的通知、你傳給他的照片、你們的小本子和認識多久，都從聊天來。
import { isUsable, loadRepo, type TalkCall } from '@/core/feature'
import { callMe, meFor, type Me } from '@/core/identity'
import type { AlbumShot, ChatLog, Notice, OurNote, PhoneCall } from '../types'

interface Line { id: string; from: 'me' | 'them'; text: string; at: number; imageId?: string; call?: TalkCall }
interface Contact { since?: number; notes?: OurNote[] }
interface Talk { lines: Line[]; contact?: Contact; me?: Me }
/** 和你的那段對話。 */
export const OURS = 'us'
const FACE = 4

async function talk(characterId: string): Promise<Talk> {
  if (!isUsable('chat')) return { lines: [] }
  const chat = await loadRepo<{ latestWith(id: string): Promise<{ messages: Line[]; contact: Contact } | undefined> }>('chat')
  const [found, me] = await Promise.all([chat.latestWith(characterId), meFor({ characterId })])
  return { lines: found?.messages ?? [], contact: found?.contact, me }
}

/** empty：還沒說過話也要有這一段（他打了草稿時）。 */
export async function ourChat(characterId: string, empty = false): Promise<ChatLog | undefined> {
  const { lines: all, me } = await talk(characterId)
  const lines = all.filter((m) => m.text).slice(-30)
  if (!lines.length && !empty) return
  return { id: OURS, name: callMe(me), seed: me?.seed ?? FACE, avatarId: me?.avatarId, at: lines.at(-1)?.at ?? 0, lines: lines.map((m) => ({ from: m.from === 'them' ? 'him' : 'them', text: m.text })) }
}
export async function lastFromYou(characterId: string): Promise<Notice | undefined> {
  const { lines, me } = await talk(characterId)
  const last = lines.filter((m) => m.from === 'me' && m.text).at(-1)
  return last && { id: last.id, app: 'chats', item: OURS, from: callMe(me), seed: me?.seed ?? FACE, avatarId: me?.avatarId, text: last.text, at: last.at }
}
export async function yourPhotos(characterId: string): Promise<AlbumShot[]> {
  const { lines } = await talk(characterId)
  return lines.flatMap((m) => (m.from === 'me' && m.imageId ? [{ id: `us-${m.id}`, what: '', at: m.at, assetId: m.imageId }] : [])).slice(-30)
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
