// 約好的電話：「半小時後打給你」「明天七點叫你起床」。時間到了 baby机 開著就會響；沒開著，下次打開時留一通未接來電。
import { i18n, formatDateTime, joined } from '@/core/i18n'
import { newId, readSetting, writeSetting } from '@/core/storage'

export interface Later { id: string; chatId: string; at: number; why: string }
const KEY = 'chat.calls'
const MOST = 3
const MINUTE = 60_000
/** 晚這麼久以內還是會打來。 */
const LATE = 10 * MINUTE

export const laterCalls = (chatId?: string): Later[] => readSetting<Later[]>(KEY, []).filter((x) => !chatId || x.chatId === chatId).sort((a, b) => a.at - b.at)
const write = (rows: Later[]): void => writeSetting(KEY, rows)
export const dropLater = (id: string): void => write(laterCalls().filter((x) => x.id !== id))

const NUMBERS: Record<string, number> = { 一: 1, 二: 2, 两: 2, 兩: 2, 三: 3, 四: 4, 五: 5, 十: 10 }
const count = (text: string): number => NUMBERS[text] ?? Number(text)
/** 「30分钟后」「半小时后」「21:30」「明天 07:00」「2026-01-02 09:00」。讀不懂、已經過去或超過一個月的不算。 */
export function whenOf(text: string, now = Date.now()): { at: number; rest: string } | undefined {
  const [soon, half, n, unit] = /^\s*(?:(半)\s*(?:个|個)?小?[时時]|(\d+|[一二两兩三四五十])\s*(?:个|個)?\s*(分钟|分鐘|分|小时|小時|钟头|鐘頭))\s*(?:以?[后後])?/.exec(text) ?? []
  if (soon) {
    const at = now + (half ? 30 : count(n) * (unit.startsWith('分') ? 1 : 60)) * MINUTE
    return at > now ? { at, rest: tidy(text.slice(soon.length)) } : undefined
  }
  const [clock, y, mo, d, day, h, min] = /^\s*(?:(?:(\d{4})[-/])?(\d{1,2})[-/](\d{1,2})\s+|(今天|今晚|明天|明早|后天|後天)\s*)?(\d{1,2})[:：](\d{2})/.exec(text) ?? []
  if (!clock || Number(h) > 23 || Number(min) > 59) return
  const at = new Date(now)
  if (mo) at.setFullYear(Number(y ?? at.getFullYear()), Number(mo) - 1, Number(d))
  at.setDate(at.getDate() + (/^明/.test(day ?? '') ? 1 : /天$/.test(day ?? '') && day !== '今天' ? 2 : 0))
  at.setHours(Number(h), Number(min), 0, 0)
  // 只寫幾點幾分、今天已經過了，就是明天。
  if (!mo && !day && at.getTime() <= now) at.setDate(at.getDate() + 1)
  const time = at.getTime()
  return time > now && time - now < 31 * 1440 * MINUTE ? { at: time, rest: tidy(text.slice(clock.length)) } : undefined
}
const tidy = (text: string): string => text.replace(/^[\s|｜，,：:]+/, '').split('\n')[0].trim().slice(0, 60)

/** 「取消」拿掉全部；「取消：時間或原因」拿掉那一通。 */
const CANCEL = /^\s*取消\s*[:：]?\s*/
/** 他約了或取消了什麼，回傳要顯示的字；沒有變就是 false。 */
export function planCall(chatId: string, text: string, now = Date.now()): string | false {
  const mine = laterCalls(chatId)
  if (CANCEL.test(text)) {
    const word = text.replace(CANCEL, '').trim()
    const time = whenOf(word, now)
    const gone = mine.filter((x) => !word || (time ? Math.abs(time.at - x.at) < MINUTE : x.why.includes(word) || word.includes(x.why)))
    gone.forEach((x) => dropLater(x.id))
    return gone.length ? i18n.global.t('chat.call.unplanned', { when: joined(gone.map(lineOf), 'semi') }) : false
  }
  const time = whenOf(text, now)
  if (!time || mine.length >= MOST || mine.some((x) => Math.abs(x.at - time.at) < 3 * MINUTE)) return false
  const row = { id: newId(), chatId, at: time.at, why: time.rest }
  write([...laterCalls(), row])
  return lineOf(row)
}
export const lineOf = ({ at, why }: Pick<Later, 'at' | 'why'>): string => [formatDateTime(new Date(at)), why].filter(Boolean).join(' ')

/** 到時間的拿出來：late 是已經過太久，只留未接來電。 */
export function takeDue(now = Date.now()): (Later & { late: boolean })[] {
  const due = laterCalls().filter((x) => x.at <= now)
  if (due.length) write(laterCalls().filter((x) => x.at > now))
  return due.map((x) => ({ ...x, late: now - x.at > LATE }))
}
