// 日期、時間、數字依介面語言格式化。
import { currentLocale } from './locale'

export function formatTime(date: Date): string {
  return new Intl.DateTimeFormat(currentLocale(), { hour: '2-digit', minute: '2-digit', hour12: false }).format(date)
}

export function formatMonthDayWeekday(date: Date): string {
  return new Intl.DateTimeFormat(currentLocale(), { month: 'long', day: 'numeric', weekday: 'short' }).format(date)
}

/** 年月日加時間，例如「2026/12/15 10:36」。 */
export function formatDateTime(date: Date): string {
  return new Intl.DateTimeFormat(currentLocale(), { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false }).format(date)
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat(currentLocale()).format(value)
}

const LUNAR_TENS = ['初', '十', '廿', '三']
const LUNAR_ONES = ['一', '二', '三', '四', '五', '六', '七', '八', '九']
const LUNAR_MONTHS: Record<string, string> = { 一月: '正月', 十一月: '冬月', 十二月: '腊月' }

function lunarDay(n: number): string {
  if (n === 10) return '初十'
  if (n === 20) return '二十'
  if (n === 30) return '三十'
  return LUNAR_TENS[Math.floor(n / 10)] + LUNAR_ONES[(n % 10) - 1]
}

/** 農曆日期，例如「丙午年冬月初六」。瀏覽器不支援農曆、或介面是英文時回傳空字串。 */
export function formatLunar(date: Date): string {
  if (currentLocale() === 'en') return ''
  try {
    const parts = new Intl.DateTimeFormat('zh-CN-u-ca-chinese', { year: 'numeric', month: 'long', day: 'numeric' }).formatToParts(date)
    const get = (type: string) => parts.find((p) => p.type === type)?.value ?? ''
    const day = Number(get('day'))
    if (!get('yearName') || !day) return ''
    const month = get('month')
    const text = `${get('yearName')}年${LUNAR_MONTHS[month] ?? month}${lunarDay(day)}`
    return currentLocale() === 'zh-TW' ? text.replace('腊', '臘').replace('闰', '閏') : text
  } catch {
    return ''
  }
}
