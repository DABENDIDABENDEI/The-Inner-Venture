// 請他寫一封信（自己想寫的，或回你的信）。用一次 API。
import { cleanText, looseJson, type LooseRow } from '@/core/ai'
import { i18n } from '@/core/i18n'
import { callMe, meFor } from '@/core/identity'
import { HANDS, hasPen, INKS, PAPERS, readPen, readSheet, setPen, sheetFor, STICKERS, TAPES } from '@/core/paper'
import { speakAs } from '@/core/prompt'
import { hashOf } from '@/core/scenes'
import { wording } from '@/core/wording'
import { ENVELOPES, type HisLetter, type Letter } from '../types'

const t = (key: string, args: Record<string, unknown> = {}): string => i18n.global.t(`letters.${key}`, args)
const TOKENS = 3000
const pad = (n: number): string => String(n).padStart(2, '0')
export const stamp = (at: number): string => { const d = new Date(at); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}` }
const inList = <T extends string>(all: readonly T[], v: unknown): T | undefined => all.find((x) => x === v)
const lines = (v: unknown, max: number): string => (typeof v === 'string' ? v.replace(/\r/g, '').replace(/[^\S\n]+/g, ' ').replace(/ *\n */g, '\n').replace(/\n{3,}/g, '\n\n').trim().slice(0, max) : '')

/** 沒選的就照角色給一種固定的。 */
export const lookFor = (id: string): Pick<Letter, 'sheet' | 'envelope' | 'stamp'> => {
  const n = hashOf(`${id}/letter`)
  return { sheet: { ...sheetFor(`${id}/letter`), tape: 'none' }, envelope: ENVELOPES[n % ENVELOPES.length], stamp: STICKERS[n % STICKERS.length] }
}
export function readLetter(raw: string, id: string): HisLetter | undefined {
  const data = looseJson(raw)
  const body = lines(data.body, 4000) || (raw.includes('{') ? '' : lines(raw, 4000))
  if (!body) return
  const look = lookFor(id)
  const hours = Number(data.hours)
  return {
    body, title: cleanText(data.title, 24), say: lines(data.say, 160), sheet: readSheet(data as LooseRow, look.sheet),
    envelope: inList(ENVELOPES, data.envelope) ?? look.envelope, stamp: inList(STICKERS, data.stamp) ?? look.stamp, ...(hours > 0 ? { hours: Math.min(hours, 72) } : {}),
  }
}

/** 和他之間最近的信，寫給 AI 看。他還沒收到的不算。 */
export function past(letters: Letter[], id: string, user: string, max = 500): string {
  return letters.filter((x) => !x.sample && (x.from === id || (x.to === id && x.delivered))).sort((a, b) => b.writtenAt - a.writtenAt).slice(0, 3).reverse()
    .map((x) => `[${t(x.from === id ? 'ai.fromYou' : 'ai.fromUser', { user, at: stamp(x.writtenAt), title: x.title })}]\n${x.body.slice(0, max)}`).join('\n\n')
}

export interface Ask { id: string; letters: Letter[]; topic?: string; arriveAt?: number; reply?: Letter }
export async function hisLetter({ id, letters, topic, arriveAt, reply }: Ask): Promise<HisLetter> {
  const user = callMe(await meFor({ characterId: id }))
  const pen = !hasPen(id)
  const before = past(letters.filter((x) => x.id !== reply?.id), id, user)
  const shape = { title: '…', body: '…\n…', paper: PAPERS[0], tape: TAPES[0], envelope: ENVELOPES[0], stamp: STICKERS[0], ...(pen ? { hand: HANDS[0], ink: INKS[0] } : {}), ...(arriveAt ? {} : { hours: 6 }), say: '…' }
  const task = [
    reply ? wording('letters.ai.reply', { user, now: stamp(Date.now()), when: stamp(reply.writtenAt), text: `${reply.title}\n${reply.body}`.trim() }) : wording('letters.ai.task', { user, now: stamp(Date.now()) }),
    ...(topic ? [wording('letters.ai.topic', { user, text: topic })] : []),
    ...(arriveAt ? [wording('letters.ai.arrive', { user, when: stamp(arriveAt) })] : []),
    ...(before ? [wording('letters.ai.past', { recent: before })] : []),
    t('ai.json', { papers: PAPERS.join(', '), tapes: TAPES.join(', '), envelopes: ENVELOPES.join(', '), stamps: STICKERS.join(', ') }),
    ...(pen ? [t('ai.pen', { hands: HANDS.join(', '), inks: INKS.join(', ') })] : []), ...(arriveAt ? [] : [t('ai.hours')]), JSON.stringify(shape),
  ].join('\n')
  const raw = await speakAs(id, task, undefined, TOKENS)
  const letter = readLetter(raw, id)
  if (!letter) throw new Error('Empty reply')
  if (pen) setPen(id, readPen(looseJson(raw)))
  return letter
}
