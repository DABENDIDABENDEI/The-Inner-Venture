// 你和他真的聊天記錄：他手機裡的那段對話、鎖屏的通知、你傳給他的照片，都從聊天來。
import { formatTime } from '@/core/i18n'
import { isUsable, loadRepo } from '@/core/feature'
import { callMe, meFor, type Me } from '@/core/identity'
import type { AlbumShot, ChatLog, LockInfo } from '../types'

interface Line { id: string; from: 'me' | 'them'; text: string; at: number; imageId?: string }
interface Talk { lines: Line[]; me?: Me }
const FACE = 4

async function talk(characterId: string): Promise<Talk> {
  if (!isUsable('chat')) return { lines: [] }
  const chat = await loadRepo<{ latestWith(id: string): Promise<{ messages: Line[] } | undefined> }>('chat')
  const [found, me] = await Promise.all([chat.latestWith(characterId), meFor({ characterId })])
  return { lines: found?.messages ?? [], me }
}

export async function ourChat(characterId: string): Promise<ChatLog[]> {
  const { lines: all, me } = await talk(characterId)
  const lines = all.filter((m) => m.text).slice(-12)
  if (!lines.length) return []
  return [{ id: 'us', name: callMe(me), seed: me?.seed ?? FACE, avatarId: me?.avatarId, at: lines.at(-1)!.at, lines: lines.map((m) => ({ from: m.from === 'them' ? 'him' as const : 'them' as const, text: m.text })) }]
}
export async function lastFromYou(characterId: string): Promise<LockInfo['notice']> {
  const { lines, me } = await talk(characterId)
  const last = lines.filter((m) => m.from === 'me' && m.text).at(-1)
  return last && { from: callMe(me), seed: me?.seed ?? FACE, avatarId: me?.avatarId, text: last.text, time: formatTime(new Date(last.at)) }
}
export async function yourPhotos(characterId: string): Promise<AlbumShot[]> {
  const { lines } = await talk(characterId)
  return lines.flatMap((m) => (m.from === 'me' && m.imageId ? [{ id: `us-${m.id}`, what: '', at: m.at, assetId: m.imageId }] : [])).slice(-30)
}
