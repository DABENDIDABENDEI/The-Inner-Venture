// 依時間排序（新的在上面），再按日期分組。日期標題的文字由畫面決定，這裡只給種類。
import type { SmsThread } from '../types'

export type DayKind = 'today' | 'yesterday' | 'weekday' | 'date'

export interface DayGroup {
  key: string
  month: number
  day: number
  kind: DayKind
  weekday: number
  threads: SmsThread[]
}

function startOfDay(d: Date): number {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
}

export function groupByDay(threads: SmsThread[], now: Date): DayGroup[] {
  const sorted = [...threads].sort((a, b) => b.at.localeCompare(a.at))
  const groups: DayGroup[] = []
  const today = startOfDay(now)
  for (const t of sorted) {
    const at = new Date(t.at)
    const key = `${at.getFullYear()}-${at.getMonth() + 1}-${at.getDate()}`
    let g = groups.find((x) => x.key === key)
    if (!g) {
      const diff = Math.round((today - startOfDay(at)) / 86_400_000)
      const kind: DayKind = diff === 0 ? 'today' : diff === 1 ? 'yesterday' : diff < 7 ? 'weekday' : 'date'
      g = { key, month: at.getMonth() + 1, day: at.getDate(), kind, weekday: at.getDay(), threads: [] }
      groups.push(g)
    }
    g.threads.push(t)
  }
  return groups
}
