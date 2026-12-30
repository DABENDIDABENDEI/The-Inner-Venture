// 瀏覽器內建的語音識別。它會自己停，沒叫它停就再打開。
import { currentLocale } from '@/core/i18n'
import type { Ear, Hearing } from './types'

interface Result { isFinal: boolean; 0: { transcript: string } }
interface Recognition extends EventTarget {
  lang: string; continuous: boolean; interimResults: boolean
  onresult: ((e: { resultIndex: number; results: ArrayLike<Result> }) => void) | null
  onerror: ((e: { error: string }) => void) | null
  onend: (() => void) | null
  start: () => void; stop: () => void; abort: () => void
}
type Maker = new () => Recognition
const maker = (): Maker | undefined => {
  if (typeof window === 'undefined') return
  const w = window as unknown as { SpeechRecognition?: Maker; webkitSpeechRecognition?: Maker }
  return w.SpeechRecognition ?? w.webkitSpeechRecognition
}
export const systemHears = (): boolean => !!maker()

export function listenSystem({ onText, onFail }: Hearing): Ear {
  const Recognition = maker()!
  let open = true
  let resting = false
  let half = ''
  let ended: (() => void) | undefined
  const r = new Recognition()
  Object.assign(r, { lang: currentLocale(), continuous: true, interimResults: true })
  r.onresult = (e) => {
    if (resting) return
    half = ''
    for (let i = e.resultIndex; i < e.results.length; i++) {
      const { isFinal, 0: { transcript } } = e.results[i]
      if (isFinal) onText(transcript.trim(), true)
      else half += transcript
    }
    if (half) onText(half.trim(), false)
  }
  r.onerror = ({ error }) => {
    if (error === 'no-speech' || error === 'aborted') return
    open = false
    onFail?.(error === 'not-allowed' || error === 'service-not-allowed' ? 'denied' : error === 'network' ? 'network' : 'data')
  }
  const begin = (): void => { try { r.start() } catch { /* 已經在聽 */ } }
  r.onend = () => {
    if (open && !resting) setTimeout(() => { if (open && !resting) begin() }, 150)
    else ended?.()
  }
  begin()
  return {
    pause(on) {
      if (resting === on || !open) return
      resting = on
      if (on) { half = ''; r.abort() } else begin()
    },
    stop: () => new Promise((done) => {
      open = false
      const finish = (): void => { clearTimeout(timer); done({ text: half }) }
      const timer = setTimeout(finish, 1200)
      ended = finish
      try { r.stop() } catch { finish() }
    }),
  }
}
