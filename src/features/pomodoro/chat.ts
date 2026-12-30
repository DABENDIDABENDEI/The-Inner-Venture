// 番茄鐘和聊天：他知道你今天專注了多久、現在是不是正在專注；可以互相邀請一起專注。
import { loadRepo, type ChatExtension } from '@/core/feature'
import { i18n } from '@/core/i18n'
import { companionFor, rememberCompanion } from '@/core/identity'
import type { PomodoroRepo } from './data/repo'
import { options } from './logic/options'
import { dayOf } from './logic/records'
import { timer } from './logic/timer'

const t = (key: string, args: Record<string, unknown> = {}): string => i18n.global.t(`pomodoro.links.${key}`, args)
const link = { feature: 'pomodoro', screen: 'home' }
/** 現在是不是正在和他專注，還剩幾分鐘。 */
async function focusing(characterId?: string): Promise<number | undefined> {
  timer.sync()
  if (!timer.running.value || timer.mode.value !== 'focus') return
  return (await companionFor('pomodoro'))?.id === characterId ? Math.ceil(timer.left.value / 60) : undefined
}

export const chat: ChatExtension = {
  knows: [{
    id: 'focus', label: 'pomodoro.links.focus', short: 'pomodoro.links.focusShort', icon: 'timer', defaultOn: true,
    build: async ({ characterId }) => {
      const today = (await (await loadRepo<PomodoroRepo>('pomodoro')).listRecords()).filter((r) => dayOf(r.at) === dayOf(Date.now()))
      const left = await focusing(characterId)
      const tasks = [...new Set(today.map((r) => r.task).filter(Boolean))].join('、')
      return [
        today.length ? t('today', { n: today.length, minutes: today.reduce((sum, r) => sum + r.minutes, 0) }) + (tasks ? `（${tasks}）` : '') : '',
        left === undefined ? '' : t('now', { minutes: left }) + (options.value.task ? `（${options.value.task}）` : ''),
      ].filter(Boolean).join('；')
    },
  }],
  invites: [{
    id: 'together', label: 'pomodoro.links.together', icon: 'timer',
    card: async (_, note) => ({ title: t('together'), ...(note ? { note } : {}), text: t('together'), link }),
    accept: async ({ characterId }) => { if (characterId) rememberCompanion('pomodoro', characterId) },
  }],
  now: [{
    id: 'focus',
    build: async ({ characterId }) => {
      const minutes = await focusing(characterId)
      return minutes === undefined ? undefined : { icon: 'timer', text: t('bar', { minutes }), link, same: timer.part() }
    },
  }],
}
