// 一輪走完或按下結束：記下專注的時間、通知其他功能，再換成休息或下一輪。
import { emit } from '@/core/events'
import { loadRepo } from '@/core/feature'
import { i18n } from '@/core/i18n'
import { callMe, meFor } from '@/core/identity'
import { platform } from '@/core/platform'
import { wording } from '@/core/wording'
import { showToast } from '@/ui'
import type { PomodoroRepo } from '../data/repo'
import { options } from './options'
import { timer, type Mode } from './timer'

const t = (key: string, args: Record<string, unknown> = {}): string => i18n.global.t(`pomodoro.${key}`, args)

/** 專注了這麼久，陪你的那位才會在聊天裡提起；關著 App 時早就走完的不提。 */
const WORTH = 15
const FRESH = 10 * 60_000

async function save(minutes: number, full: boolean, at: number): Promise<void> {
  const row = await (await loadRepo<PomodoroRepo>('pomodoro')).record(minutes, full, at)
  emit('pomodoro:finished', { task: row.task, minutes, at })
  if (row.characterId && full && minutes >= WORTH && Date.now() - at < FRESH) {
    const user = callMe(await meFor({ characterId: row.characterId }))
    emit('companion:cue', { characterId: row.characterId, topic: 'pomodoro/focus', about: wording('pomodoro.after', { user, minutes, task: row.task || t('anyTask') }) })
  }
}
const failed = (err: unknown): void => {
  console.warn('[pomodoro] save failed', err)
  showToast(t('saveFailed'), 'error')
}

export function onEnd(mode: Mode, seconds: number, at: number): void {
  platform.vibrate(200)
  if (mode === 'rest') {
    timer.ready('focus', options.value.focus * 60)
    showToast(t('restDone'))
    return
  }
  timer.ready('rest', options.value.rest * 60)
  showToast(t('focusDone', { n: Math.round(seconds / 60) }))
  save(Math.round(seconds / 60), true, at).catch(failed)
}

/** 提早結束。專注滿一分鐘才記。 */
export async function finish(): Promise<void> {
  const { mode, total, left } = timer
  timer.sync()
  const minutes = mode.value === 'focus' ? Math.floor((total.value - left.value) / 60) : 0
  const rest = mode.value === 'rest'
  timer.ready('focus', options.value.focus * 60)
  if (rest) return
  if (!minutes) return showToast(t('tooShort'))
  try {
    await save(minutes, false, Date.now())
    showToast(t('saved', { n: minutes }))
  } catch (err) { failed(err) }
}
