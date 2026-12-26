// 回覆的文字切成幾個氣泡，還有日期怎麼顯示。純函式。
import { formatMonthDayWeekday, formatTime } from '@/core/i18n'
import type { ChatMessage } from '../types'

const MAX = 12

/** 一行一個氣泡。模型有時會在開頭寫自己的名字，拿掉。太多行時剩下的併成最後一個。whole：互動模式寫的是一段敘述，不拆開。 */
export function splitBubbles(text: string, names: string[] = [], whole = false): string[] {
  if (whole) return text.trim() ? [text.trim()] : []
  const lines = text.split(/\n+/).map((l) => {
    const line = l.trim()
    const name = names.find((n) => n && (line.startsWith(`${n}：`) || line.startsWith(`${n}:`)))
    return name ? line.slice(name.length + 1).trim() : line
  }).filter(Boolean)
  return lines.length <= MAX ? lines : [...lines.slice(0, MAX - 1), lines.slice(MAX - 1).join('\n')]
}

/** 最後一次回覆的那幾則。沒有 turn 的舊訊息就取結尾連續的他的訊息。 */
export function lastTurn(messages: ChatMessage[]): ChatMessage[] {
  const last = messages.at(-1)
  if (last?.from !== 'them') return []
  const start = messages.map((m) => m.from === 'them' && m.turn === last.turn).lastIndexOf(false)
  return messages.slice(start + 1)
}

const dayOf = (at: number): number => new Date(at).setHours(0, 0, 0, 0)

export function dayLabel(at: number, words: { today: string; yesterday: string }, now = Date.now()): string {
  const days = Math.round((dayOf(now) - dayOf(at)) / 86_400_000)
  if (days === 0) return words.today
  return days === 1 ? words.yesterday : formatMonthDayWeekday(new Date(at))
}

/** 列表上：今天只寫時間，更早的寫日期。 */
export function listTime(at: number, words: { today: string; yesterday: string }, now = Date.now()): string {
  const day = dayLabel(at, words, now)
  return day === words.today ? formatTime(new Date(at)) : day
}

export function groupByDay(messages: ChatMessage[]): { day: number; items: ChatMessage[] }[] {
  const out: { day: number; items: ChatMessage[] }[] = []
  for (const m of messages) {
    const day = dayOf(m.at)
    const last = out.at(-1)
    if (last?.day === day) last.items.push(m)
    else out.push({ day, items: [m] })
  }
  return out
}
