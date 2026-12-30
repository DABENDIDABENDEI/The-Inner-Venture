// 播放、暫停、換歌、出錯時怎麼辦。畫面用 composables/usePlayback.ts，不直接用這裡。
import { watch } from 'vue'
import { isEnabled, loadRepo } from '@/core/feature'
import { i18n } from '@/core/i18n'
import { showToast } from '@/ui'
import type { MusicRepo } from '../data/repo'
import { login, settings } from '../data/settings'
import { fileOf } from '../data/tables'
import { dropFrom, EMPTY, insertNext, MODES, startQueue, step } from '../logic/queue'
import { MusicError, type Queue, type Track } from '../types'
import { addressOf, audio, forgetAddresses, start, unlock } from './engine'
import { loadLyrics } from './lyrics'
import { connect, show, showTime } from './mediaSession'
import { length, loading, playing, position, queue, savedPlace, savePlace, track, trial } from './state'
import { session } from './together'

const repo = (): Promise<MusicRepo> => loadRepo<MusicRepo>('music')
/** 每次換歌加一：慢回來的舊結果就不理。 */
let turn = 0
/** <audio> 裡現在放的是哪一首。 */
let loaded = ''
let failures = 0
/** 連續這麼多首都放不出來就停，不要一直往下跳。 */
const ENOUGH = 3
/** 換下一首也沒用的錯誤。 */
const STOPPERS = ['offline', 'server', 'limit', 'login', 'setup', 'risk']

/** 快播完時先決定好下一首，把網址拿好：慢的來源要等十幾秒，手機在背景時也比較不會斷掉。 */
let coming: { queue: Queue; index: number } | undefined
const EARLY = 45
function prepare(left: number): void {
  if (!Number.isFinite(left) || left > EARLY || coming?.queue === queue.value) return
  coming = { queue: queue.value, index: step(queue.value, 1, false) }
  const next = queue.value.tracks[coming.index]
  if (next && next.id !== track.value?.id && !fileOf(next)) void addressOf(next).catch(() => undefined)
}

const keep = (next: Queue): void => {
  queue.value = next
  void repo().then((r) => r.saveQueue(next)).catch((err: unknown) => console.warn('[music] queue not saved', err))
}

async function play(at = 0, again = false): Promise<void> {
  const x = track.value
  if (!x) return
  const mine = ++turn
  loading.value = true
  loaded = ''
  audio().pause()
  if (position.value !== at) position.value = at
  length.value = x.duration
  if (!again) void loadLyrics()
  try {
    const address = await addressOf(x, again)
    if (mine !== turn) return
    trial.value = address.trial
    loaded = x.id
    await start(address, at)
    if (mine !== turn) return
    failures = 0
    if (address.trial) showToast(i18n.global.t('music.trialToast'))
    void repo().then((r) => r.note(x)).catch(() => undefined)
  } catch (err) {
    if (mine === turn) await failed(x, err, at, again)
  } finally {
    if (mine === turn) loading.value = false
  }
}

async function failed(x: Track, err: unknown, at: number, again: boolean): Promise<void> {
  loaded = ''
  playing.value = false
  // 手機不准自動出聲：等使用者自己按播放。
  if (err instanceof DOMException) return
  const code = err instanceof MusicError ? err.code : 'data'
  // 網址可能過期了，或這個來源沒有這首，重新拿一次；自己的檔案再拿也一樣。
  if (code === 'gone' && !again && x.id.startsWith('n:')) return play(at, true)
  showToast(i18n.global.t('music.cantPlay', { title: x.title, reason: i18n.global.t(`music.error.${code}`) }), 'error')
  failures += 1
  if (STOPPERS.includes(code) || failures >= ENOUGH || queue.value.tracks.length < 2) {
    failures = 0
    return
  }
  await move(1, true)
}

async function move(by: 1 | -1, byHand: boolean): Promise<void> {
  const index = !byHand && coming?.queue === queue.value ? coming.index : step(queue.value, by, byHand)
  keep({ ...queue.value, index })
  await play()
}

function listen(): void {
  const a = audio()
  const mine = (run: () => void) => () => { if (loaded) run() }
  a.addEventListener('play', mine(() => { playing.value = true }))
  a.addEventListener('pause', mine(() => {
    playing.value = false
    savePlace()
  }))
  a.addEventListener('ended', mine(() => { void move(1, false) }))
  a.addEventListener('error', mine(() => {
    // 開始播之前的錯誤由 start() 處理，這裡是播到一半斷掉。
    if (track.value && !loading.value) void failed(track.value, new MusicError('gone'), position.value, false)
  }))
  a.addEventListener('durationchange', mine(() => { if (Number.isFinite(a.duration)) length.value = a.duration }))
  let savedAt = 0
  a.addEventListener('timeupdate', mine(() => {
    if (loading.value) return
    position.value = a.currentTime
    prepare(length.value - a.currentTime)
    if (Math.abs(a.currentTime - savedAt) < 5) return
    savedAt = a.currentTime
    savePlace()
    showTime(a.currentTime, length.value)
  }))
  window.addEventListener('pagehide', savePlace)
}

export const player = {
  /** tracks 是要接著播的整個列表。 */
  playFrom(tracks: Track[], id: string, from?: Queue['from']): void {
    unlock()
    failures = 0
    keep(startQueue(tracks, id, queue.value.mode, from))
    void play()
  },
  toggle(): void {
    if (playing.value || loading.value) return player.pause()
    unlock()
    if (loaded && loaded === track.value?.id) audio().play().catch(() => play(position.value, true))
    else void play(position.value)
  },
  /** 還在載入時按暫停：這首不播了，但留在原地。 */
  pause(): void {
    if (!loading.value) return audio().pause()
    turn += 1
    loaded = ''
    audio().pause()
    loading.value = false
    playing.value = false
  },
  move: (by: 1 | -1): void => {
    unlock()
    failures = 0
    void move(by, true)
  },
  seek(seconds: number): void {
    const to = Math.min(Math.max(0, seconds), length.value || seconds)
    position.value = to
    if (loaded) audio().currentTime = to
    savePlace()
  },
  jump(index: number): void {
    unlock()
    failures = 0
    keep({ ...queue.value, index })
    void play()
  },
  playNext(x: Track): void {
    const idle = !track.value
    keep(insertNext(queue.value, x))
    if (idle) player.jump(0)
  },
  drop(id: string): void {
    const current = track.value?.id === id
    const wasPlaying = playing.value
    keep(dropFrom(queue.value, id))
    if (!current) return
    player.stop()
    if (wasPlaying && track.value) void play()
  },
  clear(): void {
    player.stop()
    keep({ ...EMPTY, mode: queue.value.mode })
  },
  stop(): void {
    turn += 1
    loaded = ''
    audio().pause()
    playing.value = false
    loading.value = false
    position.value = 0
    length.value = track.value?.duration ?? 0
    void loadLyrics()
  },
  nextMode(): void { keep({ ...queue.value, mode: MODES[(MODES.indexOf(queue.value.mode) + 1) % MODES.length] }) },
}

let ready: Promise<void> | undefined
/** 接回上次的播放清單和位置。不會自己開始播。 */
export function restore(): Promise<void> {
  return ready ??= (async () => {
    listen()
    connect({ play: player.toggle, pause: player.pause, next: () => player.move(1), prev: () => player.move(-1), seek: player.seek })
    watch([track, playing], ([x, on]) => show(x, on))
    watch(() => [settings.value.source, settings.value.server, settings.value.quality, login.value?.uid].join(), forgetAddresses)
    watch(() => isEnabled('music'), (on) => {
      if (on) return
      player.stop()
      void session.stop()
    })
    const saved = await (await repo()).queue()
    if (!saved?.tracks.length || track.value) return
    const last = saved.tracks[saved.index]
    queue.value = saved
    position.value = savedPlace(last?.id)
    length.value = last?.duration ?? 0
    await loadLyrics()
  })().catch((err: unknown) => {
    ready = undefined
    console.error('[music] restore failed', err)
  })
}
