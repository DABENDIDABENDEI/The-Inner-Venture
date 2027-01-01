// 手寫字整段一起換上：要用的字都載好之前先用一般字型，不會一塊一塊變、也不會兩種字混著。把回傳的狀態放在 data-ink 上，樣子寫在 tokens-sheet.css。
import { onBeforeUnmount, onMounted, readonly, ref, watch, type Ref } from 'vue'
import { handReady, type Hand } from '@/core/paper'

/** wait：剛開始，先不顯示字。plain：還沒載好或載不到，用一般字型。ready：用手寫字。 */
export type InkState = 'wait' | 'plain' | 'ready'
/** 等這麼久還沒好就先用一般字型顯示（毫秒）。 */
const HOLD = 400
/** 多這麼多新的字才重新等一次；正在寫的時候一次只多幾個，不用。 */
const MANY = 12

export function useHand(read: () => [Hand, string][]): Readonly<Ref<InkState>> {
  const state = ref<InkState>('wait')
  const seen = new Set<string>()
  let turn = 0
  let timer: ReturnType<typeof setTimeout> | undefined
  const keyOf = ([hand, text]: [Hand, string]): string[] => [...new Set(text)].map((c) => hand + c)

  async function load(parts: [Hand, string][]): Promise<void> {
    const keys = parts.flatMap(keyOf)
    const fresh = keys.filter((k) => !seen.has(k))
    if (!fresh.length) { if (!keys.length) state.value = 'ready'; return }
    const mine = ++turn
    if (state.value !== 'ready' || fresh.length >= MANY) {
      state.value = 'wait'
      clearTimeout(timer)
      timer = setTimeout(() => { if (state.value === 'wait') state.value = 'plain' }, HOLD)
    }
    const done = await Promise.all(parts.map(([hand, text]) => handReady(hand, text)))
    if (mine !== turn) return
    const ok = done.every(Boolean)
    if (ok) for (const k of fresh) seen.add(k)
    state.value = ok ? 'ready' : 'plain'
  }
  watch(read, load, { immediate: true })
  onBeforeUnmount(() => { turn += 1; clearTimeout(timer) })
  return readonly(state)
}

/** 字在 slot 裡、事先不知道內容的：看 el 裡面實際有哪些字。 */
export function useHandIn(el: Readonly<Ref<HTMLElement | null>>, hand: () => Hand): Readonly<Ref<InkState>> {
  const text = ref('')
  let eye: MutationObserver | undefined
  const look = (): void => {
    const fields = [...(el.value?.querySelectorAll<HTMLTextAreaElement | HTMLInputElement>('textarea, input') ?? [])]
    text.value = [el.value?.textContent ?? '', ...fields.flatMap((f) => [f.value, f.placeholder])].join('')
  }
  onMounted(() => {
    look()
    eye = new MutationObserver(look)
    if (el.value) eye.observe(el.value, { subtree: true, childList: true, characterData: true })
  })
  onBeforeUnmount(() => eye?.disconnect())
  return useHand(() => [[hand(), text.value]])
}
