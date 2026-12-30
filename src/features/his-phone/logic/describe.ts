// 把手機裡有的東西說給 AI 聽：更新內容時避免重複；聊天時他也知道自己手機裡有什麼。
import { i18n } from '@/core/i18n'
import type { Memo, PhoneContents } from '../types'
import { sortMemos } from './merge'

const t = (key: string, args: Record<string, unknown> = {}): string => i18n.global.t(`his-phone.${key}`, args)
const clip = (s: string, max: number): string => (s.length > max ? `${s.slice(0, max)}…` : s)

/** 每一種最多說幾筆、備忘錄內文最多幾個字、聊天最後幾句。 */
export interface Limits { memos: number; body: number; shots: number; visits: number; chats: number; lines: number }
/** 更新內容時：盡量完整。 */
export const FULL: Limits = { memos: 20, body: 120, shots: 24, visits: 24, chats: 8, lines: 6 }
/** 聊天時：只說最近的，不佔太多長度。 */
export const BRIEF: Limits = { memos: 6, body: 60, shots: 4, visits: 5, chats: 3, lines: 2 }

const memoLine = (max: number) => (m: Memo): string => `- ${m.title}${m.body ? `：${clip(m.body.replace(/\n/g, '；'), max)}` : ''}`

export function describePhone(p: PhoneContents, max: Limits): string {
  const parts: [string, string][] = [
    ['memo', sortMemos(p.memos).slice(0, max.memos).map(memoLine(max.body)).join('\n')],
    ['album', p.shots.slice(0, max.shots).map((s) => (s.note ? `${s.what}（${s.note}）` : s.what)).join('；')],
    ['browser', p.visits.slice(0, max.visits).map((v) => v.text).join('；')],
    ['chats', p.chats.slice(0, max.chats).map((c) => `- ${c.name}：${c.lines.slice(-max.lines).map((l) => `${l.from === 'him' ? t('ai.me') : c.name}「${l.text}」`).join(' ')}`).join('\n')],
  ]
  const lines = parts.filter(([, text]) => text).map(([app, text]) => `${t(`apps.${app}`)}：${text.startsWith('- ') ? '\n' : ''}${text}`)
  if (p.lock) lines.push(t('ai.lock', { code: p.lock.code, hint: p.lock.hint || t('ai.none') }))
  return lines.join('\n')
}
