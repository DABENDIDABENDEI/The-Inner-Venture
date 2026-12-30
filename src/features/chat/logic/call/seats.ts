// 群通話裡有誰：接了沒、離開了沒，和一段回覆裡每句是誰說的。純函式。
import { knownTags, parseReply } from '@/core/links'
import { callMember } from '@/core/prompt'
import { sentences, spoken } from '@/core/voice'
import type { ChatContact, Member } from '../../types'
import { findMember } from '../group'
import { readTurns } from '../turns'

/** waiting 還在響；here 在通話裡；away 沒接；left 講到一半先走了。 */
export interface Seat { id: string; name: string; seed: number; avatarId?: string; state: 'waiting' | 'here' | 'away' | 'left' }
export interface Sentence { who?: string; text: string }

/** 誰沒接、誰先走了。 */
export const LEAVE = 'leave'
/** 掛斷只是一個記號，寫成 <hangup/>、<hangup></hangup> 或只有一半都算。 */
export const HANG = /<\/?hangup\s*\/?>/gi
export const DECLINE = 'decline'

/** 禁言的不算在通話裡。caller：打來的那位已經在了。 */
export const seatsOf = ({ members }: Pick<ChatContact, 'members'>, caller?: string): Seat[] | undefined => members?.filter((m) => !m.muted)
  .map((m) => ({ id: m.id, name: callMember(m), seed: m.seed, ...(m.avatarId ? { avatarId: m.avatarId } : {}), state: m.id === caller ? 'here' : 'waiting' }))
export const joined = (seats: Seat[] = []): string[] => seats.filter((s) => s.state === 'here' || s.state === 'left').map((s) => s.id)
export const absent = (seats: Seat[] = []): Seat[] => seats.filter((s) => s.state === 'away' || s.state === 'left')
/** 沒有設定自己聲音的人，用同一個聲音但音高不同，聽得出是誰在說。 */
const PITCHES = [0, 3, -3, 5, -5, 2, -2, 4, -4, 6, -6, 1]
export const pitchOf = (seats: Seat[] | undefined, who?: string): number => PITCHES[Math.max(0, seats?.findIndex((s) => s.id === who) ?? 0) % PITCHES.length]

/** 「小林：在開會」是沒接並傳一句文字；只寫名字就是默默離開。 */
export function readLeave(text: string, members: Member[]): { who: string; text: string } | undefined {
  const [, name, said = ''] = /^\s*([^：:\n]{1,24}?)\s*(?:[：:]\s*([\s\S]*))?$/.exec(text) ?? []
  const who = name && findMember(members, name)
  return who ? { who: who.id, text: said.replace(/\s+/g, ' ').trim() } : undefined
}

const escape = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const tags = (): string[] => [...knownTags(), DECLINE, LEAVE]
export const readCall = (raw: string): ReturnType<typeof parseReply> => parseReply(raw.replace(HANG, ''), tags())

/** 一段回覆是誰說了什麼、順手做了什麼。names：一對一時他可能會寫的名字。open：還在寫。 */
export function readTalk(raw: string, { members }: Pick<ChatContact, 'members'>, names: string[], user: string, open = false): { rows: Sentence[]; found: { tag: string; text: string; who?: string }[] } {
  if (members) {
    const { lines, found } = readTurns(raw.replace(HANG, ''), members, tags(), user, open)
    // at 是聊天裡排在第幾句後面，電話裡用不到。
    return { rows: lines, found: found.map(({ tag, text, who }) => ({ tag, text, ...(who ? { who } : {}) })) }
  }
  const { text, found } = readCall(raw)
  return { rows: [{ text: names.reduce((all, name) => all.replace(new RegExp(`^${escape(name)}[：:]`, 'gm'), ''), text) }], found }
}

/** 切成一句一句。最後一句還沒寫完時先不算，all：都寫完了。 */
export const cut = (rows: Sentence[], all: boolean): Sentence[] => rows.flatMap(({ who, text }, i) => {
  const { done, rest } = sentences(text)
  const whole = (all || i < rows.length - 1) && spoken(rest) ? [...done, rest.trim()] : done
  return whole.map((x) => ({ text: x, ...(who ? { who } : {}) }))
})
