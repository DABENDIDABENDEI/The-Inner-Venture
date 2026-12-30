// 自動備份的設定和每個地方上次的結果。都是這台裝置自己的，不進備份。
import { reactive, watch } from 'vue'
import { readSetting, writeSetting } from '@/core/storage'
import type { PlaceId, PlaceProblem } from './types'

export const PLACE_IDS: PlaceId[] = ['local', 'folder', 'github']
export const EVERY = [1, 3, 7] as const
export interface AutoSetting {
  on: boolean
  /** 幾天一次。 */
  every: number
  /** 資料夾和 GitHub 要不要連圖片一起放；本機的一律不放，圖片本來就在這台裝置上。 */
  images: boolean
  places: Record<PlaceId, boolean>
}
export interface Mark {
  /** 上次確定有備份到最新內容的時間。 */
  at: number
  /** 那時候內容的指紋，和那一份的時間。 */
  print: string
  saved: number
  problem?: PlaceProblem
  /** 上次失敗的時間，用來隔一陣子再試。 */
  failedAt?: number
  /** 這次的問題已經通知過了。 */
  told?: boolean
}

const DEFAULT: AutoSetting = { on: true, every: 1, images: true, places: { local: true, folder: false, github: false } }
function load(): AutoSetting {
  const saved = readSetting<Partial<AutoSetting>>('backup.auto', {})
  return { ...DEFAULT, ...saved, places: { ...DEFAULT.places, ...saved.places } }
}
export const auto = reactive<AutoSetting>(load())
export const marks = reactive<Partial<Record<PlaceId, Mark>>>(readSetting('backup.marks', {}))
watch(auto, () => writeSetting('backup.auto', auto), { flush: 'sync' })
watch(marks, () => writeSetting('backup.marks', marks), { flush: 'sync' })

const RETRY = 60 * 60_000
const dayOf = (at: number): number => {
  const d = new Date(at)
  return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86_400_000)
}
/** 看日期不看鐘點：昨天晚上備份過，今天早上打開就會再備份。失敗的隔一小時再試。 */
export function isDue(mark: Mark | undefined, every: number, now: number): boolean {
  if (mark?.failedAt && now - mark.failedAt < RETRY) return false
  return !mark?.at || dayOf(now) - dayOf(mark.at) >= every
}
