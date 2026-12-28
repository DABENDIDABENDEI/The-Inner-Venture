// 訊息列（對話、短信）的捲動，每一則要有 data-message：在底部就跟著往下，往上翻時不打擾；對話再長也只畫看得到的那一段。
import { computed, nextTick, watch, type Ref } from 'vue'
import { useKept } from './usePages'

/** 一次畫幾則。再往上捲才接著畫更早的。 */
export const PAGE = 60
/** 離頂端這麼近就先把更早的準備好，捲過去時不會看到空的。 */
const AHEAD = 900
const BOTTOM = -1
const near = (el: HTMLElement): boolean => el.scrollHeight - el.scrollTop - el.clientHeight < 120
const placeOf = (row: Element | null): number => row?.getBoundingClientRect().top ?? 0

export function useStick(scroller: Ref<HTMLElement | null>, count: () => number) {
  /** 從第幾則開始畫；跟著最新的走時是無限大，也就是最後一頁。 */
  const from = useKept('from', Infinity)
  /** 停在哪裡；從聊天資訊返回時還在。 */
  const top = useKept('top', BOTTOM)
  const start = computed(() => Math.max(0, Math.min(from.value, count() - PAGE)))
  let growing = false

  async function toBottom(): Promise<void> {
    from.value = Infinity
    top.value = BOTTOM
    await nextTick()
    scroller.value?.scrollTo({ top: scroller.value.scrollHeight })
  }
  /** 多畫一頁更早的，畫面上的字留在原地。 */
  async function older(el: HTMLElement): Promise<void> {
    if (growing) return
    growing = true
    const row = el.querySelector('[data-message]')
    const before = placeOf(row)
    from.value = Math.max(0, start.value - PAGE)
    await nextTick()
    el.scrollTop += placeOf(row) - before
    growing = false
  }
  function onScroll(el: HTMLElement): void {
    const following = near(el)
    top.value = following ? BOTTOM : el.scrollTop
    // 往上翻以後就固定從這一則開始，來了新訊息也不會把正在看的往上推。
    if (!following && from.value === Infinity) from.value = start.value
    if (el.scrollTop < AHEAD && start.value > 0) void older(el)
  }
  watch(scroller, (el, _, cleanup) => {
    if (!el) return
    el.scrollTop = top.value === BOTTOM ? el.scrollHeight : top.value
    const stay = (): void => { if (top.value === BOTTOM) el.scrollTop = el.scrollHeight }
    const scrolled = (): void => onScroll(el)
    el.addEventListener('scroll', scrolled, { passive: true })
    // 圖片比文字晚出來，會把最後一句往下推。
    el.addEventListener('load', stay, true)
    // 鍵盤、表情讓畫面變矮時也一樣。
    const sizes = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(stay)
    sizes?.observe(el)
    cleanup(() => { el.removeEventListener('scroll', scrolled); el.removeEventListener('load', stay, true); sizes?.disconnect() })
  })
  /** 還跟著最新的走才往下捲；讀資料的時候往上翻了就不拉回來。 */
  const settle = async (): Promise<void> => { if (top.value === BOTTOM) await toBottom() }
  const keep = (change: () => Promise<unknown>): Promise<void> => change().then(settle)
  return { start, toBottom, settle, keep }
}
