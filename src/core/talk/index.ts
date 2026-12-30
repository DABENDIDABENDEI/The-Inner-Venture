// 一來一往的訊息（對話、短信）共用：回覆切成幾則、哪幾則是同一次回覆、日期怎麼顯示。純函式。
import { formatMonthDayWeekday, formatTime } from '@/core/i18n'

export { FAR, monthsOn, readWhen } from './when'

/** turn：同一次回覆拆成的幾則共用一個。 */
export interface TalkLine { from: string; at: number; turn?: string }
export interface DayWords { today: string; yesterday: string }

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
export function lastTurn<M extends TalkLine>(messages: M[]): M[] {
  const last = messages.at(-1)
  if (last?.from !== 'them') return []
  const start = messages.map((m) => m.from === 'them' && m.turn === last.turn).lastIndexOf(false)
  return messages.slice(start + 1)
}

const dayOf = (at: number): number => new Date(at).setHours(0, 0, 0, 0)

export function dayLabel(at: number, words: DayWords, now = Date.now()): string {
  const days = Math.round((dayOf(now) - dayOf(at)) / 86_400_000)
  if (days === 0) return words.today
  return days === 1 ? words.yesterday : formatMonthDayWeekday(new Date(at))
}

/** 列表上：今天只寫時間，昨天寫「昨天」和時間，更早的寫日期。 */
export function listTime(at: number, words: DayWords, now = Date.now()): string {
  const day = dayLabel(at, words, now)
  const time = formatTime(new Date(at))
  if (day === words.today) return time
  return day === words.yesterday ? `${day} ${time}` : day
}

const PAUSE = 5 * 60_000

/** 隔了五分鐘或換了一天，才在中間放一次時間。start：從第幾則開始要；更早的只拿來比時間。 */
export function withStamps<M extends TalkLine>(messages: M[], words: DayWords, start = 0, now = Date.now()): { message: M; stamp?: string }[] {
  return messages.slice(start).map((message, i) => {
    const before = messages[start + i - 1]
    if (before && message.at - before.at < PAUSE && dayOf(message.at) === dayOf(before.at)) return { message }
    const day = dayLabel(message.at, words, now)
    const time = formatTime(new Date(message.at))
    return { message, stamp: day === words.today ? time : `${day} ${time}` }
  })
}
