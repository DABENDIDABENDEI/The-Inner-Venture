// 瀏覽器內建的語音：不用設定、不花錢。有哪些聲音看裝置。
import { currentLocale } from '@/core/i18n'
import { VoiceError, type Engine, type VoiceOption } from '../types'

const synth = (): SpeechSynthesis | undefined => (typeof window === 'undefined' ? undefined : window.speechSynthesis)
/** 有的瀏覽器一開始是空的，要等一下才給。 */
async function all(): Promise<SpeechSynthesisVoice[]> {
  const s = synth()
  if (!s) return []
  const now = s.getVoices()
  if (now.length) return now
  await new Promise<void>((done) => {
    const timer = setTimeout(done, 1200)
    s.addEventListener?.('voiceschanged', () => { clearTimeout(timer); done() }, { once: true })
  })
  return s.getVoices()
}
/** 同一種語言的都算，例如國語、粵語都是中文。 */
const familyOf = (lang: string): string => (/^(zh|cmn|yue)/i.test(lang) ? 'zh' : lang.slice(0, 2).toLowerCase())
/** 這段話用哪一種語言念：有中文字就是中文。 */
export const tongueOf = (text: string, locale: string): string => (/[\u3400-\u9fff]/.test(text) && familyOf(locale) !== 'zh' ? 'zh-CN' : locale)
/** 和介面語言一樣的在前面，同一個地區的最前面。 */
export function rank(voices: Pick<SpeechSynthesisVoice, 'lang' | 'name' | 'voiceURI'>[], locale: string): VoiceOption[] {
  const place = (lang: string): number => (lang.replace('_', '-') === locale ? 0 : familyOf(lang) === familyOf(locale) ? 1 : 2)
  return [...voices].sort((a, b) => place(a.lang) - place(b.lang)).map((v) => ({ id: v.voiceURI, label: v.name, note: v.lang }))
}

function speak(text: string, voice: SpeechSynthesisVoice | undefined, { speed, pitch, signal }: { speed: number; pitch: number; signal?: AbortSignal }, onStart: () => void): Promise<void> {
  const s = synth()!
  return new Promise((resolve, reject) => {
    const u = new SpeechSynthesisUtterance(text)
    if (voice) u.voice = voice
    u.lang = voice?.lang ?? tongueOf(text, currentLocale())
    u.rate = speed
    u.pitch = Math.min(2, Math.max(0, 1 + pitch / 12))
    // 有的裝置念完不會通知，照字數估一個最長的時間。
    const timer = setTimeout(resolve, 4000 + text.length * 600 / speed)
    const done = (run: () => void) => (): void => { clearTimeout(timer); run() }
    u.onstart = onStart
    u.onend = done(resolve)
    u.onerror = (e) => done(() => (e.error === 'canceled' || e.error === 'interrupted' ? resolve() : reject(new VoiceError('play', e.error))))()
    signal?.addEventListener('abort', () => { s.cancel(); done(resolve)() }, { once: true })
    s.speak(u)
  })
}

export const system: Engine = {
  id: 'system',
  ready: () => !!synth(),
  voices: async () => rank(await all(), currentLocale()),
  async say({ text, voice, speed, pitch, signal }, onStart) {
    if (!synth()) throw new VoiceError('unsupported')
    const list = await all()
    const tongue = tongueOf(text, currentLocale())
    const best = list.find((v) => v.voiceURI === voice) ?? list.find((v) => v.voiceURI === rank(list, tongue)[0]?.id && familyOf(v.lang) === familyOf(tongue))
    if (!signal?.aborted) await speak(text, best, { speed, pitch, signal }, onStart)
  },
}
