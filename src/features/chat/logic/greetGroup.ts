// 群裡的成員什麼時候自己聊起來：一天最多一次，中午到晚上之間，每天每個群不同；群建立滿幾天的日子也會有人提起。純函式。
import type { ThreadDetail } from '../data/repo'
import { dayCount, dayOf, luckOf, nextMark, sinceOf } from './days'
import { cuesOf, mayStart } from './initiative'

/** lively：成員自己聊；lonely：你好幾天沒在群裡說話，有人提到你；mark：群的紀念日。 */
export type GroupGreeting = 'lively' | 'lonely' | 'mark'
const HOUR = 3_600_000
const DAY = 24 * HOUR
const OPEN = 11
const CLOSE = 22
/** 最晚幾點以前會開始，之後打開 App 的人還來得及遇到。 */
const LATEST = 19
const LONELY = 3 * DAY
/** 你超過這麼久沒在群裡說話，就不再自己聊。 */
const FADE = 30 * DAY

/** done：每一種上次是哪一天說的。設成「被 @ 才說」的群不會自己聊。 */
export function groupDue({ contact, messages }: ThreadDetail, done: { lively?: string; mark?: string }, now = Date.now()): GroupGreeting | undefined {
  const level = cuesOf(contact)
  const mine = messages.filter((m) => m.from === 'me').at(-1)
  const open = contact.members?.filter((m) => !m.muted) ?? []
  if (level === 'off' || contact.talk === 'called' || open.length < 2 || !mine || now - mine.at > FADE || !mayStart(level, messages, false, now)) return
  const today = dayOf(now)
  const hour = (now - new Date(now).setHours(0, 0, 0, 0)) / HOUR
  const since = sinceOf(contact, messages)
  if (since && done.mark !== today && hour >= OPEN && hour < CLOSE && !nextMark(dayCount(since, now)).left) return 'mark'
  // 「偶爾」隔一天一次，不同的群錯開。
  if (done.lively === today || (level === 'some' && (dayCount(0, now) + (luckOf(contact.id) < 0.5 ? 1 : 0)) % 2)) return
  const at = OPEN + luckOf(`${contact.id}/${today}`) * (LATEST - OPEN)
  if (hour < at || hour >= CLOSE) return
  return now - mine.at > LONELY ? 'lonely' : 'lively'
}
