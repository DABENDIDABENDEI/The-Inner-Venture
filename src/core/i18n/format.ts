// 日期、時間、數字依介面語言格式化。
import { currentLocale } from './locale'

export function formatTime(date: Date): string {
  return new Intl.DateTimeFormat(currentLocale(), { hour: '2-digit', minute: '2-digit', hour12: false }).format(date)
}

export function formatMonthDayWeekday(date: Date): string {
  return new Intl.DateTimeFormat(currentLocale(), { month: 'long', day: 'numeric', weekday: 'short' }).format(date)
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat(currentLocale()).format(value)
}
