// 他打來的電話：聊天時說要打就馬上響，約好的時間到了也會響。來電卡和縮小的通話放在外殼，這裡負責告訴它要顯示什麼。
import { watch } from 'vue'
import { featureRoute, isUsable, loadRepo } from '@/core/feature'
import { unlockVoice } from '@/core/voice'
import { newId } from '@/core/storage'
import { showCall } from '@/ui'
import type { ChatRepo } from '../../data/repo'
import type { ChatMessage } from '../../types'
import { takeDue, type Later } from './later'
import { recover } from './record'
import { accept, hangUp, ring } from './session'
import { now } from './state'

const SOON = 1600
/** 剛剛沒接到，過一陣子才會再打。 */
const COOL = 10 * 60_000
const CHECK = 15_000

export const calledLately = (messages: ChatMessage[], at = Date.now()): boolean => messages.some((m) => m.call && m.from === 'them' && m.call.state !== 'done' && at - m.at < COOL)

/** 等他這次的訊息都存好再響。 */
export async function ringSoon(chatId: string, opening: string, caller?: string): Promise<void> {
  const thread = await (await loadRepo<ChatRepo>('chat')).getThread(chatId)
  if (!thread || now.value || calledLately(thread.messages)) return
  setTimeout(() => { void ring(chatId, { opening, caller: thread.contact.members && caller }) }, SOON)
}

async function due({ chatId, at, why, late }: Later & { late: boolean }): Promise<void> {
  if (!late && await ring(chatId, { why })) return
  const repo = await loadRepo<ChatRepo>('chat')
  if (await repo.getContact(chatId)) await repo.add(chatId, [{ from: 'them', text: '', turn: newId(), call: { state: 'missed', at } }], { unread: 1 })
}
async function check(): Promise<void> {
  if (!isUsable('chat')) return
  for (const call of takeDue()) await due(call).catch((err) => { console.warn('[call] due failed', err) })
}

/** 外殼要顯示的：正在響，或正在講。 */
function card(): void {
  const call = now.value
  if (!call || call.phase === 'over') return showCall()
  const { contact: { name }, chatId, phase, since } = call
  // 群通話顯示群名，頭像是打來的那位。
  const by = call.seats?.find((s) => s.id === call.caller)
  const { seed, avatarId } = by ?? call.contact
  showCall({
    name, seed, avatarId, since, by: by?.name, ringing: phase === 'ringing', to: featureRoute('chat', 'call', { id: chatId }),
    accept: () => { unlockVoice(); void accept() }, decline: () => { void hangUp() },
  })
}

export function watchCalls(): void {
  watch(now, card)
  void recover().catch((err) => { console.warn('[call] recover failed', err) })
  setTimeout(() => { void check() }, 3000)
  setInterval(() => { void check() }, CHECK)
  document.addEventListener('visibilitychange', () => { if (!document.hidden) void check() })
}
