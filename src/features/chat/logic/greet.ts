// 平常的陪伴：早上、睡前、很久沒聊、紀念日，讓角色自己來說說話；群裡的成員也會自己聊起來。只看最近常聊的幾位和幾個群，時間每天都不同；一樣受「主動消息」的設定限制。
import { aiReady } from '@/core/ai'
import { emit } from '@/core/events'
import { isUsable, loadRepo } from '@/core/feature'
import { callMe, meFor } from '@/core/identity'
import { reachable } from '@/core/notify'
import { readSetting, writeSetting } from '@/core/storage'
import { wording } from '@/core/wording'
import type { ChatRepo, ThreadDetail } from '../data/repo'
import type { CueLevel } from '../types'
import { isBlocked } from './block'
import { dayCount, dayOf, luckOf, nextMark, sinceOf } from './days'
import { live } from './engine'
import { groupDue } from './greetGroup'
import { cuesOf, mayStart, onCue } from './initiative'

export const GREETINGS = ['mark', 'morning', 'night', 'miss'] as const
export type Greeting = (typeof GREETINGS)[number]
/** 每一種上次是哪一天說的。lively 是群裡自己聊起來。 */
export type Greeted = Partial<Record<Greeting | 'lively', string>>
const HOUR = 3_600_000
const DAY = 24 * HOUR
/** 幾點到幾點之間（從半夜算起的小時）。實際幾點說，每天每個人不同。 */
const WINDOW = { morning: [7, 10.5], night: [21.5, 24] } as const
/** 多久沒聊算很久。 */
const LONG: Record<Exclude<CueLevel, 'off'>, number> = { some: 3 * DAY, often: 1.5 * DAY }
/** 超過這麼久沒說話的角色就不再主動。 */
const FADE = 30 * DAY
/** 同時最多幾位會這樣來找你。 */
const CLOSEST = 3
const GROUPS = 2

/** 現在該不該說、說哪一種。done：每一種上次是哪一天說的。 */
export function dueGreeting({ contact, messages }: ThreadDetail, done: Greeted, now = Date.now()): Greeting | undefined {
  const level = cuesOf(contact)
  const mine = messages.filter((m) => m.from === 'me').at(-1)
  if (level === 'off' || !mine || now - mine.at > FADE || !mayStart(level, messages, false, now)) return
  const today = dayOf(now)
  const hour = (now - new Date(now).setHours(0, 0, 0, 0)) / HOUR
  const since = sinceOf(contact, messages)
  if (since && done.mark !== today && hour >= 9 && !nextMark(dayCount(since, now)).left) return 'mark'
  const key = `${contact.characterId}/${today}`
  // 「偶爾」一天只挑早上或睡前其中一次。
  const only = luckOf(key) < 0.5 ? 'morning' : 'night'
  const picked = (['morning', 'night'] as const).find((kind) => {
    const [from, to] = WINDOW[kind]
    return done[kind] !== today && (level === 'often' || only === kind) && hour < to && hour >= from + luckOf(`${key}/${kind}`) * (to - from - 0.5)
  })
  if (picked) return picked
  const last = messages.at(-1)!.at
  return now - last > LONG[level] && hour >= 10 && hour < 21 && done.miss !== dayOf(last) ? 'miss' : undefined
}

const KEY = 'chat.greeted'
const doneOf = (id: string): Greeted => readSetting<Record<string, Greeted>>(KEY, {})[id] ?? {}
/** 先記下來再說，沒說成也不會一直重試。 */
const note = (id: string, done: Greeted): void => writeSetting(KEY, { ...readSetting<Record<string, Greeted>>(KEY, {}), [id]: { ...doneOf(id), ...done } })

async function greetOne(thread: ThreadDetail, now: number): Promise<boolean> {
  const characterId = thread.contact.characterId!
  const kind = dueGreeting(thread, doneOf(characterId), now)
  if (!kind) return false
  // miss 記的是「從哪天起沒聊」，同一段空白只問一次。
  note(characterId, { [kind]: kind === 'miss' ? dayOf(thread.messages.at(-1)!.at) : dayOf(now) })
  const n = dayCount(sinceOf(thread.contact, thread.messages) ?? now, now)
  if (kind === 'mark') emit('companion:day', { characterId, n })
  const user = callMe(await meFor(thread.contact))
  await onCue({ characterId, about: kind === 'mark' ? wording('chat.greet.mark', { user, n }) : wording(`chat.greet.${kind}`, { user }) })
  return true
}
async function greetGroup(thread: ThreadDetail, now: number): Promise<boolean> {
  const { contact, messages } = thread
  const due = groupDue(thread, doneOf(contact.id), now)
  if (!due) return false
  // 紀念日說過，當天就不再另外聊一次。
  note(contact.id, { lively: dayOf(now), ...(due === 'mark' ? { mark: dayOf(now) } : {}) })
  await onCue({ characterId: '', chatId: contact.id, about: wording(`chat.greet.group.${due}`, { user: callMe(await meFor(contact)), group: contact.name, n: dayCount(sinceOf(contact, messages) ?? now, now) }) })
  return true
}

/** 一次最多一位（或一個群），其他人等下一輪，才不會同時湧進來。 */
export async function greet(now = Date.now()): Promise<void> {
  if (!aiReady.value || !isUsable('chat') || Object.keys(live).length) return
  const repo = await loadRepo<ChatRepo>('chat')
  const seen = new Set<string>()
  const all = (await repo.listThreads()).sort((a, b) => (b.last?.at ?? 0) - (a.last?.at ?? 0))
  const close = all.filter(({ contact: c }) => c.characterId && !isBlocked(c) && !seen.has(c.characterId) && seen.add(c.characterId)).slice(0, CLOSEST)
  for (const { contact } of [...close, ...all.filter((x) => x.contact.members).slice(0, GROUPS)]) {
    const thread = await repo.getThread(contact.id)
    if (thread && await (contact.members ? greetGroup : greetOne)(thread, now)) return
  }
}

const FIRST = 25_000
const EVERY = 4 * 60_000
export function watchGreetings(): void {
  const look = (): void => { if (reachable()) greet().catch((err) => { console.warn('[chat] greet failed', err) }) }
  setTimeout(look, FIRST)
  setInterval(look, EVERY)
}
