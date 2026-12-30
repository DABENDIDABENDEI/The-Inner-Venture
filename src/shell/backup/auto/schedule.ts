// 什麼時候做：打開 App 一會兒之後、從背景回來時、開著的時候每半小時看一次。App 關著時瀏覽器不讓網頁做事，所以做不了。
import { emit } from '@/core/events'
import { formatDateTime, i18n } from '@/core/i18n'
import { readSetting, writeSetting } from '@/core/storage'
import { readGithub } from './githubApi'
import { backUp, PLACES, type Outcome } from './run'
import { auto, marks } from './state'
import type { PlaceId, PlaceProblem, Saved } from './types'

const START = 8000
const EACH = 30 * 60_000
const LOOK = 6 * 60 * 60_000
const DAY = 86_400_000
/** 這些過一會兒自己會好，不用打擾使用者。 */
const QUIET: PlaceProblem[] = ['offline', 'limit']
const t = (key: string, args: Record<string, unknown> = {}): string => i18n.global.t(`shell.backup.auto.${key}`, args)

/** 同一個問題只通知一次，修好之後再壞才會再說。 */
function tell(outcome: Outcome): void {
  for (const [id, problem] of Object.entries(outcome) as [PlaceId, PlaceProblem | undefined][]) {
    const mark = marks[id]
    if (!problem || !mark || mark.told || QUIET.includes(problem)) continue
    mark.told = true
    emit('notice:new', { from: 'app', text: t('notice.failed', { place: t(`place.${id}`), reason: t(`problem.${problem}`) }) })
  }
}

/** 別台裝置有沒有比這台新的備份。提醒過的不再說，兩台都常用時最多三天一次。 */
export function newerElsewhere(list: Saved[], mine: number, seen: number): Saved | undefined {
  const other = list.find((x) => !x.mine)
  return other && other.at > mine && other.at > seen + 3 * DAY ? other : undefined
}
let looked = 0
async function lookElsewhere(now: number): Promise<void> {
  if (!auto.places.github || !readGithub().token || now - looked < LOOK) return
  looked = now
  const other = newerElsewhere(await PLACES.github.list(), marks.github?.saved ?? 0, readSetting('backup.seen', 0))
  if (!other) return
  writeSetting('backup.seen', other.at)
  emit('notice:new', { from: 'app', text: t('notice.newer', { device: other.device, time: formatDateTime(new Date(other.at)) }) })
}

async function tick(): Promise<void> {
  if (!auto.on || document.visibilityState === 'hidden') return
  const run = async (): Promise<void> => {
    // 先看別台再備份：備份完這台就是最新的了。
    await lookElsewhere(Date.now()).catch((err) => console.warn('[backup] look elsewhere', err))
    tell(await backUp())
  }
  // 開了兩個分頁時只讓一個做。
  if (navigator.locks) await navigator.locks.request('baby-auto-backup', { ifAvailable: true }, async (lock) => { if (lock) await run() })
  else await run()
}

export function startAutoBackup(): void {
  const go = (): void => { void tick().catch((err) => console.warn('[backup] auto failed', err)) }
  const soon = (): void => { setTimeout(go, START) }
  soon()
  setInterval(go, EACH)
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') soon() })
}
