// 播放清單的移動：下一首、插播、拿掉一首。都是純函式。
import type { PlayMode, Queue, Track } from '../types'

export const EMPTY: Queue = { tracks: [], index: 0, mode: 'list' }
export const MODES: PlayMode[] = ['list', 'one', 'shuffle']
/** 太長的清單只留目前這首前後的部分。 */
const LONGEST = 500

export function startQueue(tracks: Track[], id: string, mode: PlayMode, from?: Queue['from']): Queue {
  const at = Math.max(0, tracks.findIndex((x) => x.id === id))
  const cut = Math.max(0, Math.min(at - 50, tracks.length - LONGEST))
  return { tracks: tracks.slice(cut, cut + LONGEST), index: at - cut, mode, from }
}

/** 下一首是第幾首。byHand：自己按的，單曲循環時也要換歌。隨機時不會抽到同一首。 */
export function step({ tracks, index, mode }: Queue, by: 1 | -1, byHand: boolean, random = Math.random): number {
  const n = tracks.length
  if (n < 2 || (mode === 'one' && !byHand)) return index
  if (mode !== 'shuffle') return (index + by + n) % n
  return (index + 1 + Math.floor(random() * (n - 1))) % n
}

/** 放到目前這首後面；本來就在清單裡的移過來。 */
export function insertNext(queue: Queue, track: Track): Queue {
  const current = queue.tracks[queue.index]
  if (!current) return { ...queue, tracks: [track], index: 0 }
  if (current.id === track.id) return queue
  const rest = queue.tracks.filter((x) => x.id !== track.id)
  const index = rest.findIndex((x) => x.id === current.id)
  return { ...queue, tracks: [...rest.slice(0, index + 1), track, ...rest.slice(index + 1)], index }
}

export function dropFrom(queue: Queue, id: string): Queue {
  const at = queue.tracks.findIndex((x) => x.id === id)
  if (at < 0) return queue
  const tracks = queue.tracks.filter((x) => x.id !== id)
  const index = at < queue.index ? queue.index - 1 : queue.index
  return { ...queue, tracks, index: Math.min(index, Math.max(0, tracks.length - 1)) }
}
