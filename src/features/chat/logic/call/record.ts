// 通話結束後存進聊天記錄。講到一半關掉 baby机 時，下次打開也會補上。
import { emit } from '@/core/events'
import { loadRepo, type TalkCall } from '@/core/feature'
import { newId, readSetting, writeSetting } from '@/core/storage'
import { wording } from '@/core/wording'
import type { ChatRepo } from '../../data/repo'
import type { NewMessage } from '../../types'
import { joined } from './seats'
import type { CallNow } from './state'

const OPEN = 'chat.call'
interface Kept { chatId: string; from: 'me' | 'them'; who?: string; call: TalkCall; did: string[] }

export function recordOf(call: CallNow, state: TalkCall['state'], at = Date.now()): TalkCall {
  const group = call.seats ? { who: joined(call.seats) } : {}
  if (state !== 'done') return { state, ...group }
  return { state, ...group, seconds: Math.max(1, Math.round((at - (call.since ?? at)) / 1000)), lines: call.lines.filter((l) => l.text.trim()).map((l) => ({ ...l })) }
}
const messageOf = ({ from, who, call, did }: Kept): NewMessage => ({ from, text: '', turn: newId(), call, ...(who && from === 'them' ? { who } : {}), ...(from === 'me' ? { state: 'read' } : {}), ...(did.length ? { did } : {}) })
const add = async (chatId: string, messages: NewMessage[], unread = 0): Promise<void> => { await (await loadRepo<ChatRepo>('chat')).add(chatId, messages, { unread }) }

/** 每說一句就記一次。 */
export const keep = (call: CallNow): void => writeSetting(OPEN, { chatId: call.chatId, from: call.by === 'me' ? 'me' : 'them', who: call.caller, call: recordOf(call, 'done'), did: call.did } satisfies Kept)
export const forget = (): void => writeSetting(OPEN, null)
export async function recover(): Promise<void> {
  const kept = readSetting<Kept | null>(OPEN, null)
  forget()
  if (kept?.call?.lines?.length) await add(kept.chatId, [messageOf(kept)])
}

export async function save(call: CallNow, state: TalkCall['state']): Promise<void> {
  forget()
  const from = call.by === 'me' ? 'me' : 'them'
  await add(call.chatId, [
    messageOf({ chatId: call.chatId, from, who: call.caller, call: recordOf(call, state), did: call.did }),
    ...call.extras.map((m) => ({ ...m, turn: newId() })),
    ...(call.excuse ? [{ from: 'them' as const, text: call.excuse, turn: newId() }] : []),
  ], state === 'missed' ? 1 : 0)
  // 他打來你沒接，他會自己傳訊息來問。
  if (from === 'them' && state !== 'done' && call.contact.characterId) {
    emit('companion:cue', { characterId: call.contact.characterId, about: wording(state === 'missed' ? 'chat.call.missedCue' : 'chat.call.declinedCue', { user: call.user }), sure: true })
  }
}
