// 草稿是怎麼改出來的：把改過的每一版打一遍、刪掉、再打下一版，停在最後留著的那句。
import { onUnmounted, ref, watch, type Ref } from 'vue'
import type { Draft } from '../types'

const TYPE = 70
const ERASE = 26
const PAUSE = 650
/** 前面相同的字不用刪掉重打。 */
export function sharedPrefix(a: string, b: string): number {
  let n = 0
  while (n < a.length && a[n] === b[n]) n++
  return n
}
/** 每一步畫面上的字和要停多久。 */
export function framesOf({ old, text }: Pick<Draft, 'old' | 'text'>): { text: string; wait: number }[] {
  const frames: { text: string; wait: number }[] = []
  let shown = ''
  for (const next of [...old, text]) {
    const keep = sharedPrefix(shown, next)
    for (let n = shown.length - 1; n >= keep; n--) frames.push({ text: shown.slice(0, n), wait: ERASE })
    for (let n = keep + 1; n <= next.length; n++) frames.push({ text: next.slice(0, n), wait: TYPE })
    if (frames.length) frames.at(-1)!.wait = PAUSE
    shown = next
  }
  return frames
}

export function useReplay(draft: Ref<Draft | undefined>) {
  const shown = ref('')
  const done = ref(false)
  let timer: ReturnType<typeof setTimeout> | undefined
  function play(): void {
    clearTimeout(timer)
    done.value = false
    shown.value = ''
    if (!draft.value) return
    const frames = framesOf(draft.value)
    const step = (i: number): void => {
      if (i >= frames.length) { done.value = true; return }
      shown.value = frames[i].text
      timer = setTimeout(() => step(i + 1), frames[i].wait)
    }
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { shown.value = draft.value.text; done.value = true } else timer = setTimeout(() => step(0), PAUSE)
  }
  watch(draft, play, { immediate: true })
  onUnmounted(() => clearTimeout(timer))
  return { shown, done, play }
}
