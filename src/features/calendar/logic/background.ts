// 打開 App 時在背後跑的：番茄鐘專注完記到當天的計劃；到時間提醒計劃和經期；完成計劃後角色來留言。
import { emit, on } from '@/core/events'
import { featureRoute, isUsable, loadRepo } from '@/core/feature'
import { i18n } from '@/core/i18n'
import { platform } from '@/core/platform'
import { readSetting, writeSetting } from '@/core/storage'
import { showMessage, showToast } from '@/ui'
import type { CalendarRepo } from '../data/repo'
import type { Remark, Task } from '../types'
import { careDate } from './care'
import { onDone } from './cheer'
import { shortDate, todayKey, toNum } from './dates'
import type { Reminder } from './remind'

/** 看到什麼時候為止的都提醒過了。每台裝置自己記，不進備份。 */
const SEEN = 'calendar.reminded'
const EVERY = 20_000
/** 沒打開 App 時錯過的，一天內的還補上。 */
const MISSED = 86_400_000
/** 晚這麼久以內不算錯過。 */
const LATE = 5 * 60_000
const t = (key: string, args: Record<string, unknown> = {}): string => i18n.global.t(`calendar.remind.${key}`, args)
const repo = (): Promise<CalendarRepo> => loadRepo<CalendarRepo>('calendar')

export function reminderText({ kind, name, date, time, at }: Reminder, now: number): string {
  const left = toNum(date) - toNum(todayKey(new Date(now)))
  if (kind === 'period') return left > 0 ? t('period', { n: left }) : t('periodToday')
  const when = [left === 0 ? t('today') : left === 1 ? t('tomorrow') : shortDate(date), time].filter(Boolean).join(' ')
  return t(now - at > LATE ? 'missed' : 'plan', { when, name })
}

export async function check(now = Date.now()): Promise<void> {
  if (!isUsable('calendar')) return
  const seen = readSetting(SEEN, 0)
  // 先記下來再發，另一個分頁就不會重複提醒。
  writeSetting(SEEN, now)
  // 第一次用，或裝置的時間往回調過。
  if (!seen || seen > now) return
  const due = await (await repo()).reminders(Math.max(seen, now - MISSED), now)
  if (!due.length) return
  platform.vibrate(200)
  const text = due.map((x) => reminderText(x, now)).join('\n')
  // 短信會跳提醒並留下記錄；短信停用時只跳提醒。
  if (isUsable('sms')) emit('notice:new', { from: 'calendar', text })
  else showToast(text)
  await careDate(due.filter((x) => now - x.at < LATE), (x) => reminderText(x, now))
}

/** 角色留言了：不在計劃頁時跳橫幅，點了打開那一件的留言。 */
function tellRemark([first]: Remark[], plans: Task[]): void {
  if (!first || window.location.hash.startsWith('#/app/calendar/day')) return
  const to = featureRoute('calendar', 'day', { date: first.date, talk: first.planId })
  showMessage({ name: first.name, seed: first.seed, avatarId: first.avatarId, to }, i18n.global.t('calendar.remark.came', { plan: plans.find((k) => k.id === first.planId)?.name ?? '', text: first.text }))
}

export default function start(): void {
  on('calendar:task-done', ({ id, date, by }) => { if (!by && isUsable('calendar')) onDone({ id, date }, tellRemark) })
  on('pomodoro:finished', ({ task, minutes, at, plan }) => {
    if (!isUsable('calendar')) return
    repo().then((r) => r.addFocus(todayKey(new Date(at)), task || i18n.global.t('calendar.focus.name'), minutes, plan))
      .catch((err) => console.warn('[calendar] focus failed', err))
  })
  const look = (): void => { check().catch((err) => console.warn('[calendar] reminder failed', err)) }
  setInterval(look, EVERY)
  document.addEventListener('visibilitychange', () => { if (!document.hidden) look() })
  look()
}
