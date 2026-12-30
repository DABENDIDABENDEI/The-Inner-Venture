// 角色主動發短信：打開著 App 時每分鐘看一次，太久沒往來就發。照每段短信自己的設定；沒設過時平常不發，在對話裡被拉黑才會。
import { aiReady } from '@/core/ai'
import { isUsable } from '@/core/feature'
import { reachable } from '@/core/notify'
import type { SmsThread } from '../types'
import { chatSides, type ChatSide } from './chatSide'
import { ask, live, smsRepo, viewing } from './engine'

const MINUTE = 60_000
const HOUR = 60 * MINUTE
/** 可以選的間隔（小時）。0 是不發。 */
export const EVERY = [0, 3, 8, 24] as const
const WHEN_SHUT = 3
/** 連續主動發這麼多次你都沒回，就等你回了再說。 */
export const LIMIT = 3
/** 沒發成功（例如斷網）時，隔這麼久再試。 */
const RETRY = 15 * MINUTE
const isNight = (now: number): boolean => { const h = new Date(now).getHours(); return h >= 23 || h < 8 }

type Timing = Pick<SmsThread, 'every' | 'alone' | 'at' | 'last' | 'blockedAt'>
/** 實際的間隔。號碼也被拉黑時，要自己選過才會發。 */
export const everyOf = ({ every, blockedAt }: Pick<SmsThread, 'every' | 'blockedAt'>, side?: ChatSide): number => every ?? (side?.shutAt && !blockedAt ? WHEN_SHUT : 0)

export function isDue(t: Timing, now: number, side?: ChatSide): boolean {
  const every = everyOf(t, side)
  if (!every || t.alone >= LIMIT) return false
  // 剛在對話裡被拉黑，那一則還沒發成功：不用等。
  if (side?.shutAt && !t.blockedAt && (!t.last || t.at < side.shutAt)) return true
  return !isNight(now) && now - Math.max(t.at, side?.at ?? 0) >= every * HOUR
}

const tried = new Map<string, number>()
let busy = false

export async function checkNudges(now = Date.now()): Promise<void> {
  if (busy || !aiReady.value || !isUsable('sms') || !reachable()) return
  busy = true
  try {
    const [threads, sides] = await Promise.all([(await smsRepo()).listThreads(), chatSides()])
    for (const t of threads) {
      const side = sides.get(t.id)
      if (t.notice || !isDue(t, now, side) || live[t.id] || viewing.value === t.id || now - (tried.get(t.id) ?? 0) < RETRY) continue
      tried.set(t.id, now)
      if (await ask(t.id, t.blockedAt ? 'blocked' : side?.shutAt ? 'shut' : 'first')) tried.delete(t.id)
    }
  } catch (err) { console.warn('[sms] nudge failed', err) } finally { busy = false }
}

export function watchNudges(): void {
  const check = (): void => { void checkNudges() }
  setTimeout(check, 5000)
  setInterval(check, MINUTE)
}
