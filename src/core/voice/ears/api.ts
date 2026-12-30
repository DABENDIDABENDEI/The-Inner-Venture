// 錄音交給 OpenAI 相容的服務轉成文字。通話時聽到停頓就送出一句；傳語音時錄到停下來為止。
import { currentLocale } from '@/core/i18n'
import { base, post } from '../engines/http'
import { voiceKeys, voiceSettings } from '../settings'
import { VoiceError } from '../types'
import type { Ear, Hearing } from './types'

/** 音量超過這個算有人說話；安靜這麼久算說完一句；太短的當成雜音。 */
const LOUD = 0.045
const SILENCE = 900
const SHORTEST = 350

export const apiHears = (): boolean => typeof MediaRecorder !== 'undefined' && !!navigator.mediaDevices?.getUserMedia && !!voiceKeys.value.openai && !!voiceSettings.value.apis.openai.endpoint

export async function transcribe(audio: Blob): Promise<string> {
  const form = new FormData()
  form.append('file', audio, /mp4|m4a/.test(audio.type) ? 'voice.m4a' : 'voice.webm')
  form.append('model', voiceSettings.value.earModel)
  form.append('language', currentLocale().slice(0, 2))
  const res = await post(`${base(voiceSettings.value.apis.openai.endpoint)}/audio/transcriptions`, voiceKeys.value.openai ?? '', form)
  return ((await res.json()) as { text?: string }).text?.trim() ?? ''
}

/** 每一格的音量。 */
function meter(stream: MediaStream, onLevel: (level: number) => void): () => void {
  const ctx = new AudioContext()
  const node = ctx.createAnalyser()
  node.fftSize = 1024
  ctx.createMediaStreamSource(stream).connect(node)
  const data = new Float32Array(node.fftSize)
  const timer = setInterval(() => {
    node.getFloatTimeDomainData(data)
    onLevel(Math.min(1, Math.sqrt(data.reduce((n, x) => n + x * x, 0) / data.length)))
  }, 60)
  return () => { clearInterval(timer); void ctx.close() }
}
function recorder(stream: MediaStream) {
  let parts: Blob[] = []
  const make = (): MediaRecorder => {
    const r = new MediaRecorder(stream)
    r.ondataavailable = (e) => { if (e.data.size) parts.push(e.data) }
    return r
  }
  let now = make()
  return {
    get on() { return now.state === 'recording' },
    start() { if (now.state !== 'inactive') return; parts = []; now = make(); now.start() },
    cut: () => new Promise<Blob>((done) => {
      if (now.state === 'inactive') return done(new Blob(parts))
      now.onstop = () => done(new Blob(parts, { type: now.mimeType || 'audio/webm' }))
      now.stop()
    }),
  }
}

export async function listenApi({ onText, onLevel, onFail, whole }: Hearing): Promise<Ear> {
  let stream: MediaStream
  try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }) } catch (err) { throw new VoiceError('denied', err) }
  const tape = recorder(stream)
  let resting = false
  let [began, heard] = [0, 0]
  const send = async (): Promise<void> => {
    const long = heard - began > SHORTEST
    const audio = await tape.cut()
    if (!long || resting) return
    onText('…', false)
    await transcribe(audio).then((text) => onText(text, true)).catch((err) => onFail?.(err instanceof VoiceError && err.code === 'network' ? 'network' : 'data'))
  }
  if (whole) tape.start()
  const quiet = meter(stream, (level) => {
    onLevel?.(resting ? 0 : level)
    if (whole || resting) return
    const t = Date.now()
    if (level > LOUD) {
      heard = t
      if (!tape.on) { began = t; tape.start() }
    } else if (tape.on && t - heard > SILENCE) void send()
  })
  return {
    pause(on) { resting = on; if (on && tape.on && !whole) void tape.cut() },
    async stop() {
      quiet()
      const audio = tape.on ? await tape.cut() : undefined
      for (const track of stream.getTracks()) track.stop()
      if (!audio?.size) return { text: '' }
      return whole ? { text: await transcribe(audio), audio } : { text: '' }
    },
  }
}
