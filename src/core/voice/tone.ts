// 等待接聽、來電、掛斷的聲音：用程式做，不用另外放音檔。
type Note = [hz: number, at: number, long: number]
interface Tone { notes: Note[]; every?: number; loud: number; shape: OscillatorType }
const TONES = {
  /** 撥出去：嘟——，隔四秒一聲。 */
  dial: { notes: [[440, 0, 1]], every: 5, loud: 0.05, shape: 'sine' },
  /** 來電：輕輕的四個音，重複。 */
  ring: { notes: [[659, 0, 0.5], [784, 0.22, 0.5], [988, 0.44, 0.6], [784, 0.9, 0.7], [659, 1.4, 0.5], [784, 1.62, 0.5], [1175, 1.84, 0.9]], every: 3.6, loud: 0.09, shape: 'triangle' },
  end: { notes: [[480, 0, 0.18], [400, 0.24, 0.26]], loud: 0.05, shape: 'sine' },
} satisfies Record<string, Tone>

/** 開始響，回傳停下來的函式。瀏覽器不讓出聲時就安靜。 */
export function playTone(kind: keyof typeof TONES): () => void {
  const { notes, every, loud, shape }: Tone = TONES[kind]
  let ctx: AudioContext
  try { ctx = new AudioContext() } catch { return () => {} }
  const round = (): void => {
    for (const [hz, at, long] of notes) {
      const [osc, gain] = [ctx.createOscillator(), ctx.createGain()]
      const from = ctx.currentTime + at
      osc.type = shape
      osc.frequency.value = hz
      gain.gain.setValueAtTime(0, from)
      gain.gain.linearRampToValueAtTime(loud, from + 0.02)
      gain.gain.exponentialRampToValueAtTime(0.0001, from + long)
      osc.connect(gain).connect(ctx.destination)
      osc.start(from)
      osc.stop(from + long)
    }
  }
  round()
  const timer = every ? setInterval(round, every * 1000) : undefined
  const stop = (): void => { clearInterval(timer); if (ctx.state !== 'closed') void ctx.close() }
  if (!every) setTimeout(stop, 1200)
  return stop
}
