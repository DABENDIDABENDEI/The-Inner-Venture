// 節日：國曆的、農曆的、第幾個星期幾的，和清明、冬至。只放兩岸三地日期都一樣的。
import { toKey, toNum } from './dates'
import { lunarOf } from './lunar'

const SOLAR = {
  '1-1': 'newYear', '2-14': 'valentine', '3-8': 'women', '3-14': 'white', '4-1': 'fools', '5-1': 'labour', '5-20': 'love',
  '10-31': 'halloween', '12-24': 'xmasEve', '12-25': 'xmas', '12-31': 'yearEnd',
} as const
const LUNAR = { '1-1': 'spring', '1-15': 'lantern', '5-5': 'dragon', '7-7': 'qixi', '8-15': 'moon', '9-9': 'chongyang' } as const
export type Festival = (typeof SOLAR)[keyof typeof SOLAR] | (typeof LUNAR)[keyof typeof LUNAR] | 'eve' | 'mother' | 'qingming' | 'dongzhi'
export const FESTIVALS: Festival[] = [...Object.values(SOLAR), ...Object.values(LUNAR), 'eve', 'mother', 'qingming', 'dongzhi']

/** 節氣在那個月的幾號（2000–2099 年的算法）。 */
const term = (year: number, base: number): number => Math.floor((year % 100) * 0.2422 + base) - Math.floor((year % 100) / 4)
/** 這一年的冬至剛好過了半夜，算出來會多一天。 */
const EARLY = 2021

function floating(year: number, month: number, day: number): Festival | undefined {
  if (month === 4 && day === term(year, 4.81)) return 'qingming'
  if (month === 12 && day === term(year, 21.94) - (year === EARLY ? 1 : 0)) return 'dongzhi'
  // 五月第二個星期日
  if (month === 5 && day > 7 && day <= 14 && new Date(year, 4, day).getDay() === 0) return 'mother'
  return undefined
}

export function festivalsOn(n: number): Festival[] {
  const [year, month, day] = toKey(n).split('-').map(Number)
  const lunar = lunarOf(n)
  const old = !lunar || lunar.leap ? undefined : lunar.month === 12 && lunar.last ? 'eve' : LUNAR[`${lunar.month}-${lunar.day}` as keyof typeof LUNAR]
  return [old, SOLAR[`${month}-${day}` as keyof typeof SOLAR], floating(year, month, day)].filter((x): x is Festival => !!x)
}
export const festivalsAt = (date: string): Festival[] => festivalsOn(toNum(date))
