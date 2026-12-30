// 通話時聽你說話：一句說完、停一下就送出去。他在說話時先不聽，免得把他的聲音聽成你的。
import { canHear, listen, type Ear } from '@/core/voice'

const PAUSE = 900
export type HearFail = 'denied' | 'unsupported' | 'network' | 'data'
interface Options { onHalf: (text: string) => void; onSaid: (text: string) => void; onFail: (why: HearFail) => void }

export function openEar({ onHalf, onSaid, onFail }: Options) {
  let ear: Ear | undefined
  let opening: Promise<void> | undefined
  let shut = false
  let rest = false
  let done: string[] = []
  let timer: ReturnType<typeof setTimeout> | undefined
  function flush(): void {
    const text = done.join('').trim()
    done = []
    if (text) onSaid(text)
  }
  async function open(): Promise<void> {
    if (!canHear()) return onFail('unsupported')
    try {
      const made = await listen({
        onText: (text, final) => {
          clearTimeout(timer)
          if (final && text) done.push(text)
          onHalf([...done, final ? '' : text].join(''))
          if (final) timer = setTimeout(flush, PAUSE)
        },
        onFail,
      })
      if (shut) void made.stop()
      else { ear = made; ear.pause(rest) }
    } catch { onFail('denied') }
  }
  return {
    start: (): void => { shut = false; if (!ear) opening ??= open().finally(() => { opening = undefined }) },
    pause: (on: boolean): void => { rest = on; ear?.pause(on) },
    stop: (): void => { shut = true; clearTimeout(timer); done = []; void ear?.stop().catch(() => {}); ear = undefined },
  }
}
