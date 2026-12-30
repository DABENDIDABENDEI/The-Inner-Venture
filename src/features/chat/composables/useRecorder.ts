// 按住說話：錄音和轉成文字。瀏覽器內建的識別只有文字；用 API 時還會留下錄音。
import { onUnmounted, ref } from 'vue'
import { hush, listen, VoiceError, type Ear, type VoiceErrorCode } from '@/core/voice'

export interface Recording { text: string; seconds: number; audio?: Blob }
export type RecordState = 'idle' | 'opening' | 'on' | 'reading'

const LONGEST = 60

/** 錄了幾秒；到最久時通知。 */
function useTimer(onLongest: () => void) {
  const seconds = ref(0)
  let since = 0
  let timer: ReturnType<typeof setInterval> | undefined
  const halt = (): void => clearInterval(timer)
  function run(): void {
    halt()
    since = Date.now()
    timer = setInterval(() => {
      seconds.value = Math.floor((Date.now() - since) / 1000)
      if (seconds.value >= LONGEST) onLongest()
    }, 200)
  }
  return { seconds, run, halt, length: () => Math.max(1, Math.round((Date.now() - since) / 1000)) }
}

/** 聽到的字：說完的一句句接起來，後面是還沒說完的。 */
function useWords() {
  const text = ref('')
  let said: string[] = []
  return {
    text,
    clear: () => { said = []; text.value = '' },
    add: (words: string, final: boolean) => {
      if (final) said.push(words)
      text.value = [...said, final ? '' : words].join('')
    },
    all: (rest: string) => [...said, rest].join('').trim(),
  }
}

export function useRecorder(onLongest: () => void) {
  const state = ref<RecordState>('idle')
  const level = ref(0)
  const { text, clear, add, all } = useWords()
  const { seconds, run, halt, length } = useTimer(onLongest)
  let ear: Ear | undefined
  let failed: VoiceErrorCode | undefined

  async function start(): Promise<VoiceErrorCode | undefined> {
    if (state.value !== 'idle') return
    hush()
    state.value = 'opening'
    clear()
    seconds.value = 0
    failed = undefined
    try {
      ear = await listen({ whole: true, onText: add, onLevel: (v) => { level.value = v }, onFail: (why) => { failed = why } })
    } catch (err) {
      state.value = 'idle'
      return err instanceof VoiceError ? err.code : 'denied'
    }
    state.value = 'on'
    run()
  }
  async function stop(): Promise<Recording | VoiceErrorCode> {
    halt()
    const long = length()
    state.value = 'reading'
    try {
      const { text: rest, audio } = await ear!.stop()
      const words = all(rest)
      return !words && failed ? failed : { text: words, seconds: long, ...(audio ? { audio } : {}) }
    } catch (err) {
      return err instanceof VoiceError ? err.code : 'data'
    } finally {
      ear = undefined
      state.value = 'idle'
      level.value = 0
    }
  }
  function drop(): void {
    halt()
    void ear?.stop().catch(() => {})
    ear = undefined
    state.value = 'idle'
  }
  onUnmounted(drop)
  return { state, text, level, seconds, start, stop, drop }
}
