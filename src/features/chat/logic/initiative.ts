// 角色主動來找你：別的功能說「剛剛發生了什麼」（companion:cue），這裡照每段對話的設定決定要不要讓他說，說了就像平常的訊息一樣存進對話。
// 每次用一次 API，所以有間隔和每天的上限；你一直沒回時，他也會停下來等你。
import { aiReady } from '@/core/ai'
import type { AppEvents } from '@/core/events'
import { isUsable, loadRepo } from '@/core/feature'
import { mayKnow } from '@/core/links'
import type { ChatRepo } from '../data/repo'
import type { ChatContact, ChatMessage, CueLevel } from '../types'
import { isBlocked } from './block'
import { talkingWith } from './call/state'
import { live, reply } from './engine'

type Cue = AppEvents['companion:cue']
const MINUTE = 60_000
const DAY = 24 * 60 * MINUTE
/** gap：和上一則訊息至少隔多久；most：一天最多幾次。 */
export const PACE: Record<Exclude<CueLevel, 'off'>, { gap: number; most: number }> = { some: { gap: 90 * MINUTE, most: 4 }, often: { gap: 15 * MINUTE, most: 12 } }
/** 你正等著他反應的事，隔一下就能說，但一天也有上限。 */
const SURE = { gap: 0, most: 16 }
/** 連續主動說了這麼多次你都沒回，就等你回了再說。 */
export const LIMIT = 3
export const cuesOf = (contact?: Pick<ChatContact, 'cues'>): CueLevel => contact?.cues ?? 'some'

/** 同一次回覆拆成的幾則只算一次。 */
const turns = (messages: ChatMessage[]): number => new Set(messages.filter((m) => m.cue).map((m) => m.turn ?? m.id)).size

export function mayStart(level: CueLevel, messages: ChatMessage[], sure = false, now = Date.now()): boolean {
  if (level === 'off') return false
  const { gap, most } = sure ? SURE : PACE[level]
  const last = messages.at(-1)
  if (last && now - last.at < gap) return false
  const sinceMe = messages.slice(messages.map((m) => m.from).lastIndexOf('me') + 1)
  return turns(sinceMe) < LIMIT && turns(messages.filter((m) => now - m.at < DAY)) < most
}

const WAIT = 5000
const TRIES = 12
/** 他正在回你時，等他說完。 */
export async function settled(chatId: string): Promise<boolean> {
  for (let i = 0; live[chatId]; i++) {
    if (i >= TRIES) return false
    await new Promise((r) => { setTimeout(r, WAIT) })
  }
  return true
}

/** 照這段對話的設定開口。正在講電話，就不用再傳訊息。 */
async function start(chatId: string, about: string, sure?: boolean): Promise<void> {
  if (talkingWith(chatId)) return
  const thread = await (await loadRepo<ChatRepo>('chat')).getThread(chatId)
  if (thread && mayStart(cuesOf(thread.contact), thread.messages, sure)) await reply(chatId, false, about)
}

/** 群裡的成員聊起來。 */
async function onGroupCue(chatId: string, about: string, sure?: boolean): Promise<void> {
  if (aiReady.value && isUsable('chat') && await settled(chatId)) await start(chatId, about, sure)
}

/** 同時發生好幾件事時，一件一件說。 */
let queue: Promise<void> = Promise.resolve()
async function take({ characterId, about, sure, topic }: Cue): Promise<void> {
  if (!aiReady.value || !isUsable('chat')) return
  const repo = await loadRepo<ChatRepo>('chat')
  const found = await repo.latestWith(characterId)
  // 還沒聊過的角色不主動出現。
  if (!found || isBlocked(found.contact) || !await settled(found.contact.id)) return
  // 你不讓他知道的事，他不會提。
  if (topic && !mayKnow(topic, found.contact.links)) return
  await start(found.contact.id, about, sure)
}
const line = (run: () => Promise<void>): Promise<void> => queue = queue.then(run).catch((err) => { console.warn('[chat] cue failed', err) })
export const onCue = (cue: Cue): Promise<void> => line(() => (cue.chatId ? onGroupCue(cue.chatId, cue.about, cue.sure) : take(cue)))
