// 把手機裡有的東西說給 AI 聽：更新內容時避免重複；聊天時他也知道自己手機裡有什麼。
import { i18n } from '@/core/i18n'
import type { ChatLine, HisMoney, Memo, PhoneCall, PhoneContents } from '../types'
import { sortMemos } from './merge'

const t = (key: string, args: Record<string, unknown> = {}): string => i18n.global.t(`his-phone.${key}`, args)
const clip = (s: string, max: number): string => (s.length > max ? `${s.slice(0, max)}…` : s)

/** 他打出去的、對方打來的、沒接到的。 */
export const kindOf = (c: PhoneCall): 'out' | 'in' | 'missed' => (c.out ? 'out' : c.seconds ? 'in' : 'missed')
/** 每一種最多說幾筆、備忘錄內文最多幾個字、聊天最後幾句。 */
export interface Limits { memos: number; body: number; shots: number; visits: number; songs: number; bills: number; calls: number; chats: number; lines: number }
/** 更新內容時：盡量完整。 */
export const FULL: Limits = { memos: 20, body: 120, shots: 24, visits: 24, songs: 16, bills: 16, calls: 12, chats: 8, lines: 6 }
/** 聊天時：只說最近的，不佔太多長度。 */
export const BRIEF: Limits = { memos: 6, body: 60, shots: 4, visits: 5, songs: 3, bills: 3, calls: 3, chats: 3, lines: 2 }

const memoLine = (max: number) => (m: Memo): string => `- ${m.title}${m.body ? `：${clip(m.body.replace(/\n/g, '；'), max)}` : ''}`
/** 收回的、你代他發的，都要標出來，他才知道那句不是自己說的。 */
const lineText = (l: ChatLine, name: string): string => `${l.from === 'him' ? t(l.you ? 'ai.you' : 'ai.me') : name}「${l.text}」${l.gone ? t('ai.gone') : ''}`
/** 刪掉的照片只有他自己知道為什麼。 */
const shotText = (s: PhoneContents['shots'][number]): string => `${s.what}${s.note ? `（${s.note}）` : ''}${s.gone ? t('ai.deleted', { why: s.secret }) : ''}`

const callText = (c: PhoneCall): string => `${t(`calls.${kindOf(c)}`)} ${c.name}${c.mail ? t('ai.mail', { text: c.mail }) : ''}`

/** 他和你之間的帳、餘額。寫新內容時要對得上，也不要再寫一次。 */
export function moneyText({ bills, cents }: HisMoney, user: string): string {
  const rows = bills.slice(0, FULL.bills).map((b) => `${b.what} ${b.amount}`).join('；')
  return [cents === undefined ? '' : t('ai.balance', { n: (cents / 100).toFixed(2) }), rows && t('ai.between', { user, text: rows })].filter(Boolean).join('\n')
}

export function describePhone(p: PhoneContents, max: Limits): string {
  const parts: [string, string][] = [
    ['memo', sortMemos(p.memos).slice(0, max.memos).map(memoLine(max.body)).join('\n')],
    ['album', p.shots.slice(0, max.shots).map(shotText).join('；')],
    ['browser', p.visits.slice(0, max.visits).map((v) => v.text).join('；')],
    ['music', p.songs.slice(0, max.songs).map((s) => [s.name, s.artist].filter(Boolean).join(' - ')).join('；')],
    ['wallet', p.bills.slice(0, max.bills).map((b) => `${b.what} ${b.amount}`).join('；')],
    ['calls', p.calls.slice(0, max.calls).map(callText).join('；')],
    ['chats', p.chats.slice(0, max.chats).map((c) => `- ${c.name}：${c.lines.slice(-max.lines).map((l) => lineText(l, c.name)).join(' ')}`).join('\n')],
  ]
  const lines = parts.filter(([, text]) => text).map(([app, text]) => `${t(`apps.${app}`)}：${text.startsWith('- ') ? '\n' : ''}${text}`)
  if (p.draft) lines.push(t('ai.draft', { text: p.draft.text }))
  if (p.look?.wall && !p.look.assetId) lines.push(t('ai.wall', { text: p.look.wall }))
  else if (p.look?.assetId) lines.push(t('ai.wall', { text: t('fromYou') }))
  if (p.lock) lines.push(t('ai.lock', { code: p.lock.code, hint: p.lock.hint || t('ai.none') }))
  return lines.join('\n')
}
