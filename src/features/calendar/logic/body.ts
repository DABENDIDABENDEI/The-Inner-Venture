// 經期前後身體的狀況：流量、痛經、症狀。
export const LEVELS = [1, 2, 3] as const
export type Level = (typeof LEVELS)[number]
export const SIGNS = ['back', 'head', 'breast', 'bloat', 'tired', 'low', 'irritable', 'acne', 'sleep', 'appetite'] as const
export type Sign = (typeof SIGNS)[number]
/** flow 流量、pain 痛經，都是 1 到 3，沒記就沒有。 */
export interface Body { flow?: Level; pain?: Level; signs?: Sign[] }

export const isEmpty = (b: Body): boolean => !b.flow && !b.pain && !b.signs?.length

/** 最常出現的幾種，和各有幾天。 */
export function commonSigns(days: Body[], count = 3): { sign: Sign; days: number }[] {
  return SIGNS.map((sign) => ({ sign, days: days.filter((d) => d.signs?.includes(sign)).length }))
    .filter((x) => x.days > 1).sort((a, b) => b.days - a.days).slice(0, count)
}
