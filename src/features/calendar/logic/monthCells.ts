// 把一個月的資料排成日曆格子（週日開頭），前面補空格。
import type { DayRecord } from '../types'

export type MonthCell = { kind: 'blank'; key: string } | { kind: 'day'; key: string; record: DayRecord; isToday: boolean; isFuture: boolean }

export function buildMonthCells(year: number, month: number, days: DayRecord[], today: Date): MonthCell[] {
  const lead = new Date(year, month - 1, 1).getDay()
  const cells: MonthCell[] = Array.from({ length: lead }, (_, i) => ({ kind: 'blank', key: `b${i}` }))
  const todayKey = today.getFullYear() * 10000 + (today.getMonth() + 1) * 100 + today.getDate()
  for (const record of days) {
    const key = year * 10000 + month * 100 + record.day
    cells.push({ kind: 'day', key: `d${record.day}`, record, isToday: key === todayKey, isFuture: key > todayKey })
  }
  return cells
}

export function dateKey(year: number, month: number, day: number): string {
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

export function shiftMonth(year: number, month: number, delta: number): { year: number; month: number } {
  const d = new Date(year, month - 1 + delta, 1)
  return { year: d.getFullYear(), month: d.getMonth() + 1 }
}
