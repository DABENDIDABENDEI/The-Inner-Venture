// 他說話：一句一句念，字幕跟著走。沒有聲音可以用時，照念的速度顯示字幕。
import { hush, prepare, say, secondsOf } from '@/core/voice'

export interface Mouth {
  /** 再多說一句。before：等這件事做完才說。 */
  add: (sentence: string, before?: Promise<void>) => void
  /** 都說完了才結束。 */
  done: () => Promise<void>
  shut: () => void
}
interface Options { who?: string; silent: () => boolean; onSay: (sentence: string) => void; onFail: (err: unknown) => void }

const pause = (ms: number, signal: AbortSignal): Promise<void> => new Promise((resolve) => {
  const timer = setTimeout(resolve, ms)
  signal.addEventListener('abort', () => { clearTimeout(timer); resolve() }, { once: true })
})

export function openMouth({ who, silent, onSay, onFail }: Options): Mouth {
  const abort = new AbortController()
  const { signal } = abort
  let line: Promise<void> = Promise.resolve()
  async function speak(sentence: string): Promise<void> {
    if (signal.aborted) return
    // 聲音出來時才上字幕；沒有聲音就直接上。
    let shown = false
    const show = (): void => { if (!shown && !signal.aborted) { shown = true; onSay(sentence) } }
    if (!silent()) {
      try { await say(sentence, { who, id: 'call', signal, onStart: show }); show(); return } catch (err) { onFail(err) }
    }
    show()
    await pause(secondsOf(sentence) * 850, signal)
  }
  return {
    add(sentence, before) {
      if (!silent()) prepare(sentence, who)
      line = line.then(() => before).then(() => speak(sentence))
    },
    done: () => line,
    shut: () => { abort.abort(); hush() },
  }
}
