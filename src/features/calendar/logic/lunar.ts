// 農曆：查表換算。瀏覽器內建的農曆在初一接近半夜的年份會差一天（例如 2027 年春節），所以不用。
import { i18n, currentLocale } from '@/core/i18n'
import { toNum } from './dates'

const START = toNum('2020-01-25')
/** 2020 年起一年一個數：最低 4 位是閏幾月，往上 12 位是臘月到正月是不是大月（30 天），最高位是閏月是不是大月。 */
const YEARS = [
  0x07954, 0x06aa0, 0x0ad50, 0x05b52, 0x04b60, 0x0a6e6, 0x0a4e0, 0x0d260, 0x0ea65, 0x0d530, 0x05aa0, 0x076a3, 0x096d0, 0x04afb,
  0x04ad0, 0x0a4d0, 0x1d0b6, 0x0d250, 0x0d520, 0x0dd45, 0x0b5a0, 0x056d0, 0x055b2, 0x049b0, 0x0a577, 0x0a4b0, 0x0aa50, 0x1b255,
  0x06d20, 0x0ada0, 0x14b63, 0x09370, 0x049f8, 0x04970, 0x064b0, 0x168a6, 0x0ea50, 0x06b20, 0x1a6c4, 0x0aae0, 0x092e0,
]
export interface LunarDay {
  month: number
  day: number
  leap: boolean
  /** 這個月的最後一天（臘月的就是除夕）。 */
  last: boolean
}

function monthsOf(info: number): { month: number; leap: boolean; days: number }[] {
  const leapAt = info & 0xf
  return Array.from({ length: 12 }, (_, i) => i + 1).flatMap((month) => {
    const usual = { month, leap: false, days: info & (0x10000 >> month) ? 30 : 29 }
    return month === leapAt ? [usual, { month, leap: true, days: info & 0x10000 ? 30 : 29 }] : [usual]
  })
}

/** n 是 toNum() 的第幾天。表以外的年份沒有。 */
export function lunarOf(n: number): LunarDay | undefined {
  let left = n - START
  if (left < 0) return undefined
  for (const info of YEARS) {
    for (const { month, leap, days } of monthsOf(info)) {
      if (left < days) return { month, leap, day: left + 1, last: left + 1 === days }
      left -= days
    }
  }
  return undefined
}

/** 「农历十一月廿二」；英文介面不顯示農曆。 */
export function lunarText(n: number): string {
  const found = currentLocale() === 'en' ? undefined : lunarOf(n)
  if (!found) return ''
  const t = (key: string, args: Record<string, unknown> = {}): string => i18n.global.t(`calendar.lunar.${key}`, args)
  const { month, day, leap } = found
  const name = day % 10 ? `${t(`tens.${Math.floor(day / 10)}`)}${t(`digits.${day % 10}`)}` : t(`whole.${day}`)
  return t('text', { month: (leap ? t('leap') : '') + t(`months.${month}`), day: name })
}
