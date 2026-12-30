// 在聊天記錄裡找一段話，連同前後幾句一起拿出來。純函式。
import type { ChatMessage } from '../types'

const AROUND = 2
const MOST = 6
/** 正在說的這幾句不用找。 */
const NOW = 4

/** 好幾個詞用空格隔開，對到越多的越前面；一樣多就新的在前。靠得近的合成一段。 */
export function searchTalk(messages: ChatMessage[], query: string): ChatMessage[][] {
  const rows = messages.filter((m) => m.text)
  const words = query.toLowerCase().split(/[\s,，、|]+/).filter(Boolean)
  const score = (text: string): number => words.filter((w) => text.toLowerCase().includes(w)).length
  const hits = rows.slice(0, Math.max(0, rows.length - NOW)).map((m, at) => ({ at, n: score(m.text) })).filter((h) => h.n)
    .sort((a, b) => b.n - a.n || b.at - a.at)
  const taken = new Set<number>()
  const out: ChatMessage[][] = []
  for (const { at } of hits) {
    if (out.length >= MOST || taken.has(at)) continue
    const from = Math.max(0, at - AROUND)
    const to = Math.min(rows.length, at + AROUND + 1)
    for (let i = from; i < to; i++) taken.add(i)
    out.push(rows.slice(from, to))
  }
  return out
}
