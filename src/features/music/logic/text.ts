// 搜尋結果的關鍵字標亮、時間格式、目前歌詞行。都是純函式。
import type { LyricLine } from '../types'

export interface TextPart { text: string; hit: boolean }

export function splitHighlight(text: string, query: string): TextPart[] {
  const q = query.trim().toLowerCase()
  if (!q) return [{ text, hit: false }]
  const parts: TextPart[] = []
  let rest = text
  for (let i = rest.toLowerCase().indexOf(q); i >= 0; i = rest.toLowerCase().indexOf(q)) {
    if (i > 0) parts.push({ text: rest.slice(0, i), hit: false })
    parts.push({ text: rest.slice(i, i + q.length), hit: true })
    rest = rest.slice(i + q.length)
  }
  if (rest) parts.push({ text: rest, hit: false })
  return parts
}

export function mss(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

export function mmss(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds))
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`
}

export function progressOf(position: number, duration: number): number {
  if (duration <= 0) return 0
  return Math.min(1, Math.max(0, position / duration))
}

export function currentLine(lines: LyricLine[], position: number): number {
  let idx = 0
  lines.forEach((l, i) => { if (l.at <= position) idx = i })
  return idx
}

/** 以目前行為中心取一段歌詞，回傳每行和它離中心的距離（給大小和透明度用）。 */
export function lyricWindow(lines: LyricLine[], current: number, radius = 3): { line: LyricLine; dist: number; i: number }[] {
  const from = Math.max(0, current - radius)
  return lines.slice(from, current + radius + 1).map((line, i) => ({ line, i: from + i, dist: Math.abs(from + i - current) }))
}
