// 查找聊天記錄和匯出：哪些訊息符合、寫成純文字。
import { formatMonthDayWeekday, formatTime, labeled } from '@/core/i18n'
import type { ChatMessage } from '../types'
import { gistOf } from './quote'

export const TABS = ['all', 'star', 'media'] as const
export type HistoryTab = (typeof TABS)[number]

/** 說過的話才列；做的事、用的工具、拍一拍不列。 */
const isSaid = (m: ChatMessage): boolean => !m.event && !m.steps && !!gistOf(m)
/** 可以找的字：內容、轉成文字的語音、分享的標題、通話裡說的。 */
export const wordsOf = (m: ChatMessage): string => [gistOf(m), ...(m.call?.lines ?? []).map((l) => l.text)].join('\n')

export function lookUp(messages: ChatMessage[], tab: HistoryTab, q = ''): ChatMessage[] {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean)
  const fits = (m: ChatMessage): boolean => {
    if (tab === 'star' && !m.stars?.length) return false
    if (tab === 'media' && !(m.imageId && !m.sticker)) return false
    const text = words.length ? wordsOf(m).toLowerCase() : ''
    return words.every((w) => text.includes(w))
  }
  return messages.filter((m) => isSaid(m) && fits(m)).reverse()
}

/** 找到的字前面太長時，從那附近開始顯示；切成符合和不符合的幾段。 */
export function markWords(text: string, q: string, before = 16): { text: string; hit: boolean }[] {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean)
  if (!words.length) return [{ text, hit: false }]
  const first = Math.min(...words.map((w) => text.toLowerCase().indexOf(w)).filter((i) => i >= 0))
  const shown = Number.isFinite(first) && first > before * 2 ? `…${text.slice(first - before)}` : text
  const cut = new RegExp(`(${words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'gi')
  return shown.split(cut).filter(Boolean).map((x) => ({ text: x, hit: words.includes(x.toLowerCase()) }))
}

interface Names { nameOf: (m: ChatMessage) => string; callerOf: (line: { me?: boolean; who?: string }) => string; eventOf: (m: ChatMessage) => string }
const dayOf = (at: number): string => { const d = new Date(at); return `${d.getFullYear()} · ${formatMonthDayWeekday(d)}` }
/** 每天一段，每則寫上誰、幾點、說了什麼。 */
export function toText(head: string[], messages: ChatMessage[], { nameOf, callerOf, eventOf }: Names): string {
  const out = [...head]
  let day = ''
  for (const m of messages) {
    if (m.event ? !eventOf(m) : !isSaid(m)) continue
    const today = dayOf(m.at)
    if (today !== day) out.push('', `—— ${today} ——`)
    day = today
    const time = formatTime(new Date(m.at))
    if (m.event) { out.push('', `${time}  ${eventOf(m)}`); continue }
    out.push('', `${nameOf(m)}  ${time}`)
    if (m.quote) out.push(`> ${m.quote.text}`)
    // 內文保留原本的換行，通話把說過的話接在下面。
    const kind = gistOf({ ...m, text: '', share: undefined })
    out.push([kind, m.text || m.share?.title].filter(Boolean).join(' '))
    out.push(...(m.call?.lines ?? []).map((l) => `  ${labeled(callerOf(l), l.text)}`))
  }
  return `${out.join('\n').trim()}\n`
}
