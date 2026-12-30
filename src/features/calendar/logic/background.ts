// 番茄鐘專注完，記到當天的計劃。
import { on } from '@/core/events'
import { isUsable, loadRepo } from '@/core/feature'
import { i18n } from '@/core/i18n'
import type { CalendarRepo } from '../data/repo'
import { todayKey } from './dates'

export default function start(): void {
  on('pomodoro:finished', ({ task, minutes, at }) => {
    if (!isUsable('calendar')) return
    loadRepo<CalendarRepo>('calendar').then((r) => r.addFocus(todayKey(new Date(at)), task || i18n.global.t('calendar.focus.name'), minutes))
      .catch((err) => console.warn('[calendar] focus failed', err))
  })
}
