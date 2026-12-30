// 鎖定畫面和耳機上的播放控制。不支援的瀏覽器就跳過。
import { sized } from '../logic/covers'
import type { Track } from '../types'

export interface Controls { play: () => void; pause: () => void; next: () => void; prev: () => void; seek: (seconds: number) => void }
const session = (): MediaSession | undefined => (typeof navigator !== 'undefined' && 'mediaSession' in navigator ? navigator.mediaSession : undefined)

export function connect(c: Controls): void {
  const s = session()
  const actions: [MediaSessionAction, MediaSessionActionHandler][] = [
    ['play', c.play], ['pause', c.pause], ['nexttrack', c.next], ['previoustrack', c.prev],
    ['seekto', ({ seekTime }) => { if (seekTime !== undefined) c.seek(seekTime) }],
  ]
  for (const [name, run] of actions) {
    try { s?.setActionHandler(name, run) } catch { /* 這個瀏覽器沒有這個按鈕 */ }
  }
}
export function show(track: Track | undefined, playing: boolean): void {
  const s = session()
  if (!s || typeof MediaMetadata === 'undefined') return
  s.metadata = track ? new MediaMetadata({ title: track.title, artist: track.artist, album: track.album ?? '', artwork: track.pic ? [{ src: sized(track.pic, 256), sizes: '512x512' }] : [] }) : null
  s.playbackState = !track ? 'none' : playing ? 'playing' : 'paused'
}
export function showTime(position: number, duration: number): void {
  if (!duration || position > duration) return
  try { session()?.setPositionState?.({ duration, position, playbackRate: 1 }) } catch { /* 長度還沒確定 */ }
}
