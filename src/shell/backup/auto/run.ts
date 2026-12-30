// 做備份：看哪些地方到時間了、內容有沒有變，一個一個存。一個地方失敗不影響其他的。
import { ref } from 'vue'
import { contentKeys } from '@/core/storage'
import { backupFiles, fingerprint } from '../content'
import { folderPlace } from './folder'
import { githubPlace } from './github'
import { local } from './local'
import { auto, isDue, marks, PLACE_IDS, type Mark } from './state'
import { problemOf, type Place, type PlaceId, type PlaceProblem } from './types'

export const PLACES: Record<PlaceId, Place> = { local, folder: folderPlace, github: githubPlace }
export const working = ref(false)
const MINUTE = 60_000

/** 內容沒變而且那一份還在，就不用再存一份，免得把比較舊的擠掉。 */
async function stillThere(id: PlaceId, mark: Mark | undefined, print: string, check: boolean): Promise<boolean> {
  if (mark?.print !== print) return false
  return !check || (await PLACES[id].list()).some((x) => x.mine && x.at === mark.saved)
}

async function saveTo(id: PlaceId, content: string, now: number, check: boolean): Promise<PlaceProblem | undefined> {
  const old = marks[id]
  const images = id !== 'local' && auto.images
  const print = images ? `${content}+` : content
  try {
    if (await stillThere(id, old, print, check)) {
      marks[id] = { at: now, print, saved: old!.saved }
      return undefined
    }
    const at = Math.floor(now / MINUTE) * MINUTE
    await PLACES[id].save(backupFiles({ secrets: false, images }, at), at)
    marks[id] = { at: now, print, saved: at }
    return undefined
  } catch (err) {
    const problem = problemOf(err)
    console.warn('[backup] auto', id, problem)
    marks[id] = { at: 0, print: '', saved: 0, ...old, problem, failedAt: now }
    return problem
  }
}

export type Outcome = Partial<Record<PlaceId, PlaceProblem | undefined>>
/** force：不管時間，選到的地方都做。回傳做過的地方和各自的問題；什麼都不用做時是空的。 */
export async function backUp({ force = false, now = Date.now() } = {}): Promise<Outcome> {
  const todo = PLACE_IDS.filter((id) => auto.places[id] && (force || isDue(marks[id], auto.every, now)))
  if (working.value || !todo.length) return {}
  working.value = true
  try {
    // 剛裝好、什麼都還沒有的時候不用備份。
    if (!force && !(await contentKeys()).tables.length) return {}
    const print = await fingerprint()
    const out: Outcome = {}
    for (const id of todo) out[id] = await saveTo(id, print, now, force)
    return out
  } finally { working.value = false }
}
