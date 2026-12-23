// 播放狀態（整個功能共用一份）：目前的歌、位置、播放中、收藏。假資料模式下用計時器假裝在播。
import { computed, ref, shallowRef } from 'vue'
import { loadRepo } from '@/core/feature'
import type { MusicRepo } from '../data/repo'
import type { LyricLine, NowPlaying, Track } from '../types'
import { currentLine, progressOf } from '../logic/text'

const now = shallowRef<NowPlaying>()
const track = ref<Track>()
const lyrics = ref<LyricLine[]>([])
const position = ref(0)
const playing = ref(false)
let ticker: ReturnType<typeof setInterval> | undefined
let loading: Promise<void> | undefined

const repo = (): Promise<MusicRepo> => loadRepo<MusicRepo>('music')

async function loadTrack(id: string, at = 0): Promise<void> {
  const r = await repo()
  const [tr, ly] = await Promise.all([r.getTrack(id), r.getLyrics(id)])
  track.value = tr
  lyrics.value = ly
  position.value = at
}

function tick(): void {
  if (!track.value) return
  if (position.value + 1 >= track.value.duration) void skip(1)
  else position.value += 1
}

function setPlaying(on: boolean): void {
  playing.value = on
  if (ticker) clearInterval(ticker)
  ticker = on ? setInterval(tick, 1000) : undefined
}

async function skip(step: 1 | -1): Promise<void> {
  const n = now.value
  if (!n || !track.value) return
  const i = n.queue.indexOf(track.value.id)
  const next = n.queue[(i + step + n.queue.length) % n.queue.length]
  await loadTrack(next)
}

async function playTrack(id: string): Promise<void> {
  await ensure()
  await loadTrack(id)
  setPlaying(true)
}

async function toggleFav(): Promise<void> {
  if (!track.value) return
  const on = !track.value.faved
  track.value = { ...track.value, faved: on }
  await (await repo()).setFaved(track.value.id, on)
}

function ensure(): Promise<void> {
  loading ??= (async () => {
    const n = await (await repo()).getNowPlaying()
    now.value = n
    await loadTrack(n.trackId, n.position)
    setPlaying(true)
  })().catch((err: unknown) => {
    loading = undefined
    throw err
  })
  return loading
}

/** 正在播的歌；暫停或還沒打開過音樂時沒有。 */
export const nowListening = (): Track | undefined => (playing.value ? track.value : undefined)

export function usePlayback() {
  ensure().catch((err: unknown) => console.error('[music] playback failed', err))
  const duration = computed(() => track.value?.duration ?? 0)
  return {
    now, track, lyrics, position, playing, duration,
    progress: computed(() => progressOf(position.value, duration.value)),
    lineIndex: computed(() => currentLine(lyrics.value, position.value)),
    queueIndex: computed(() => (now.value && track.value ? now.value.queue.indexOf(track.value.id) : -1)),
    toggle: () => setPlaying(!playing.value),
    next: () => skip(1),
    prev: () => skip(-1),
    seek: (ratio: number) => { position.value = Math.round(duration.value * Math.min(1, Math.max(0, ratio))) },
    playTrack,
    toggleFav,
  }
}
