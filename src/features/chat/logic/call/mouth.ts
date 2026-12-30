// 他說話：一句一句念，字幕跟著走。沒有聲音可以用時，照念的速度顯示字幕。
import { hush, prepare, say, secondsOf } from '@/core/voice'
import type { Sentence } from './seats'

export interface Mouth {
  /** 再多說一句。before：等這件事做完才說。 */
  add: (sentence: Sentence, before?: Promise<void>) => void
  /** 都說完了才結束。 */
  done: () => Promise<void>
  shut: () => void
}
/** who：句子沒寫是誰說的，就是他。pitch：沒設過自己聲音的人用的音高。 */
interface Options { who?: string; pitch?: (who?: string) => number; silent: () => boolean; onSay: (sentence: Sentence) => void; onFail: (err: unknown) => void }

const pause = (ms: number, signal: AbortSignal): Promise<void> => new Promise((resolve) => {
  const timer = setTimeout(resolve, ms)
  signal.addEventListener('abort', () => { clearTimeout(timer); resolve() }, { once: true })
})

export function openMouth({ who: only, pitch, silent, onSay, onFail }: Options): Mouth {
  const abort = new AbortController()
  const { signal } = abort
  let line: Promise<void> = Promise.resolve()
  async function speak(sentence: Sentence): Promise<void> {
    const { text, who = only } = sentence
    if (signal.aborted) return
    // 聲音出來時才上字幕；沒有聲音就直接上。
    let shown = false
    const show = (): void => { if (!shown && !signal.aborted) { shown = true; onSay(sentence) } }
    if (!silent()) {
      try { await say(text, { who, pitch: pitch?.(who), id: 'call', signal, onStart: show }); show(); return } catch (err) { onFail(err) }
    }
    show()
    await pause(secondsOf(text) * 850, signal)
  }
  return {
    add(sentence, before) {
      if (!silent()) prepare(sentence.text, sentence.who ?? only, pitch?.(sentence.who))
      line = line.then(() => before).then(() => speak(sentence))
    },
    done: () => line,
    shut: () => { abort.abort(); hush() },
  }
}
