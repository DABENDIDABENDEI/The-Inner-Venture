// 念出來。全 App 同時只有一個聲音：新的一開始，舊的就停。
import { shallowRef } from 'vue'
import { clip } from './clips'
import { ENGINES } from './engines'
import { spoken } from './text'
import { voiceKeys, voiceOf, voiceSettings } from './settings'
import { VoiceError, type SpeechJob, type VoiceOption } from './types'

export interface SayOptions {
  /** 哪位角色，用他自己的聲音。 */
  who?: string
  /** 他沒設過自己的音高時用這個。好幾個人用同一個聲音時，才聽得出是誰。 */
  pitch?: number
  /** 這段聲音的名字，畫面用來知道正在念哪一則。 */
  id?: string
  signal?: AbortSignal
  onStart?: () => void
}
/** 正在念的是哪一段（SayOptions.id）。 */
export const speaking = shallowRef('')
let now: AbortController | undefined
let player: HTMLAudioElement | undefined
const audio = (): HTMLAudioElement => (player ??= new Audio())

/** 手機要先在使用者點擊時出過聲，之後才能自己播。在點擊的當下呼叫。 */
export function unlockVoice(): void {
  const a = audio()
  if (a.dataset.open) return
  a.dataset.open = '1'
  a.src = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA='
  void a.play().catch(() => {})
  if (voiceSettings.value.kind === 'system') try { window.speechSynthesis?.speak(new SpeechSynthesisUtterance('')) } catch { /* 沒有內建語音 */ }
}

const engine = () => ENGINES[voiceSettings.value.kind]
const apiOf = () => { const s = voiceSettings.value; return s.kind === 'system' ? { endpoint: '', model: '', voice: s.systemVoice } : s.apis[s.kind] }
export const voiceReady = (): boolean => engine().ready(apiOf(), voiceKeys.value[voiceSettings.value.kind] ?? '')
export const listVoices = (): Promise<VoiceOption[]> => engine().voices(apiOf(), voiceKeys.value[voiceSettings.value.kind] ?? '')

function jobFor(text: string, who = '', pitch = 0): SpeechJob {
  const s = voiceSettings.value
  const own = voiceOf(who)
  const api = apiOf()
  return { text, api, apiKey: voiceKeys.value[s.kind] ?? '', voice: own.voices?.[s.kind] || api.voice, speed: own.speed ?? s.speed, pitch: own.pitch ?? (own.voices?.[s.kind] ? 0 : pitch) }
}
const make = (job: SpeechJob): Promise<Blob> => {
  const { api, voice, speed, pitch, text } = job
  return clip([voiceSettings.value.kind, api.model, voice, speed, pitch, text].join('|'), () => engine().make!(job))
}
/** 先把下一句做好，念完這句才不用等。內建的不用。 */
export function prepare(text: string, who?: string, pitch?: number): void {
  const line = spoken(text)
  if (line && engine().make && voiceReady()) void make(jobFor(line, who, pitch)).catch(() => {})
}

function play(blob: Blob, signal: AbortSignal, onStart: () => void): Promise<void> {
  const url = URL.createObjectURL(blob)
  const a = audio()
  return new Promise<void>((resolve, reject) => {
    const stop = (): void => { a.pause(); resolve() }
    signal.addEventListener('abort', stop, { once: true })
    a.onended = () => resolve()
    a.onerror = () => reject(new VoiceError('play'))
    a.onplaying = onStart
    a.src = url
    a.play().catch((err) => (signal.aborted ? resolve() : reject(new VoiceError('play', err))))
  }).finally(() => URL.revokeObjectURL(url))
}

/** 播一段錄好的聲音（例如你傳的語音）。回傳有沒有播完；被停下來或換別的在播就是 false。 */
export const playClip = (blob: Blob, options: SayOptions = {}): Promise<boolean> => take(options, (signal, onStart) => play(blob, signal, onStart))

async function take({ id = '', signal, onStart }: SayOptions, run: (signal: AbortSignal, onStart: () => void) => Promise<void>): Promise<boolean> {
  now?.abort()
  const mine = new AbortController()
  now = mine
  signal?.addEventListener('abort', () => mine.abort(), { once: true })
  if (signal?.aborted) return false
  speaking.value = id
  try { await run(mine.signal, () => onStart?.()) } finally {
    if (now === mine) { now = undefined; speaking.value = '' }
  }
  return !mine.signal.aborted
}

/** 念完才結束。回傳有沒有念完；被停下來或換別的在念就是 false。 */
export async function say(text: string, options: SayOptions = {}): Promise<boolean> {
  const line = spoken(text)
  if (!line) return true
  if (!voiceReady()) throw new VoiceError('setup')
  const job = jobFor(line, options.who, options.pitch)
  return take(options, async (signal, onStart) => {
    const e = engine()
    if (e.say) return e.say({ ...job, signal }, onStart)
    const blob = await make(job)
    if (!signal.aborted) await play(blob, signal, onStart)
  })
}
export const hush = (): void => now?.abort()
