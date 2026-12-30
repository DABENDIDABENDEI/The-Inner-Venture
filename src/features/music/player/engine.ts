// 真正發出聲音的地方：整個功能共用一個 <audio>。
import { readImage } from '@/core/storage'
import { source, type Playable } from '../data/sources'
import { fileOf } from '../data/tables'
import { MusicError, type Track } from '../types'

let el: HTMLAudioElement | undefined
let unlocked = false
/** 0.05 秒的無聲音檔。 */
const SILENCE = 'data:audio/wav;base64,UklGRkQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YSAAAACAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgA=='

export function audio(): HTMLAudioElement {
  if (!el) {
    el = new Audio()
    el.preload = 'auto'
  }
  return el
}
/** 手機只有在使用者按下的當下才准開始出聲，而網址要等一下才拿得到。所以按下時先播一段無聲的，之後就能自己接著播。 */
export function unlock(): void {
  if (unlocked) return
  const a = audio()
  if (!a.src) a.src = SILENCE
  a.play().then(() => { unlocked = true }).catch(() => undefined)
}

export interface Address { url: string; trial: boolean }
/** 網址過一陣子就失效，只留十分鐘。 */
const KEEP = 10 * 60_000
const known = new Map<string, Address & { at: number }>()
/** 正在拿的，同一首不要問兩次。 */
const asking = new Map<string, Promise<Playable>>()
let fileUrl = ''

async function openFile(id: string): Promise<Address> {
  const blob = await readImage(id)
  if (!blob) throw new MusicError('gone')
  if (fileUrl) URL.revokeObjectURL(fileUrl)
  fileUrl = URL.createObjectURL(blob)
  return { url: fileUrl, trial: false }
}
/** 這首歌的網址。again：上次的網址放不出來，重新拿一次。 */
export async function addressOf(track: Track, again = false): Promise<Address> {
  const file = fileOf(track)
  if (file) return openFile(file)
  const old = known.get(track.id)
  if (old && !again && Date.now() - old.at < KEEP) return old
  const asked = (again ? undefined : asking.get(track.id)) ?? source().play(track, again).finally(() => asking.delete(track.id))
  asking.set(track.id, asked)
  const { url, trial = false } = await asked
  const got = { url, trial, at: Date.now() }
  known.set(track.id, got)
  return got
}
/** 換了音源或音質，之前的網址都不算。 */
export const forgetAddresses = (): void => {
  known.clear()
  asking.clear()
}

/** 載入並播放。at 要等讀到長度才跳得過去。 */
export async function start({ url }: Address, at: number): Promise<void> {
  const a = audio()
  a.src = url
  if (at > 1) a.addEventListener('loadedmetadata', () => { if (a.src && at < a.duration - 1) a.currentTime = at }, { once: true })
  try {
    await a.play()
  } catch (err) {
    if (err instanceof DOMException && (err.name === 'AbortError' || err.name === 'NotAllowedError')) throw err
    throw new MusicError('gone', err)
  }
  unlocked = true
}
