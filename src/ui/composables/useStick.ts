// 訊息列（對話、短信）的捲動，每一則要有 data-message：在底部就跟著往下，往上翻時不打擾；對話再長也只畫看得到的那一段。
import { computed, nextTick, ref, watch, type Ref } from 'vue'
import { useKept } from './usePages'

/** 一次畫幾則。再往上捲才接著畫更早的。 */
export const PAGE = 60
/** 離頂端這麼近就先把更早的準備好，捲過去時不會看到空的。 */
const AHEAD = 900
const BOTTOM = -1
const near = (el: HTMLElement): boolean => el.scrollHeight - el.scrollTop - el.clientHeight < 120
const placeOf = (row: Element | null): number => row?.getBoundingClientRect().top ?? 0

/** 畫哪一段：從第幾則到第幾則。 */
function useSpan(count: () => number) {
  /** 從第幾則開始畫；跟著最新的走時是無限大，也就是最後一頁。 */
  const from = useKept('from', Infinity)
  /** 平常畫到最新；跳回很久以前的某一則時只畫那附近。 */
  const to = useKept('to', Infinity)
  const start = computed(() => Math.max(0, Math.min(from.value, count() - PAGE)))
  const end = computed(() => Math.min(to.value, count()))
  const until = (n: number): void => { to.value = n >= count() ? Infinity : n }
  /** 往上翻以後就固定從這一則開始，來了新訊息也不會把正在看的往上推。 */
  const hold = (): void => { if (from.value === Infinity) from.value = start.value }
  /** 這一則要在畫出來的裡面。 */
  function include(index: number): void {
    if (index >= start.value && index < end.value) return hold()
    from.value = Math.max(0, index - PAGE / 2)
    until(index + PAGE / 2)
  }
  return { start, end, hold, include, latest: () => { from.value = to.value = Infinity }, older: () => { from.value = Math.max(0, start.value - PAGE) }, newer: () => until(end.value + PAGE), atEnd: () => to.value === Infinity }
}

/** 捲動時回報；跟著最新的走時，內容變高或畫面變矮都留在最下面。 */
function useFollow(scroller: Ref<HTMLElement | null>, top: Ref<number>, onScroll: (el: HTMLElement) => void): void {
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
}

export function useStick(scroller: Ref<HTMLElement | null>, count: () => number) {
  const span = useSpan(count)
  const { start, end } = span
  /** 往上翻了超過一個畫面。 */
  const away = ref(false)
  /** 停在哪裡；從聊天資訊返回時還在。 */
  const top = useKept('top', BOTTOM)
  let growing = false

  async function toBottom(): Promise<void> {
    span.latest()
    top.value = BOTTOM
    away.value = false
    await nextTick()
    scroller.value?.scrollTo({ top: scroller.value.scrollHeight })
  }
  /** 多畫一頁更早的，畫面上的字留在原地。 */
  async function older(el: HTMLElement): Promise<void> {
    if (growing) return
    growing = true
    const row = el.querySelector('[data-message]')
    const before = placeOf(row)
    span.older()
    await nextTick()
    el.scrollTop += placeOf(row) - before
    growing = false
  }
  /** 捲到某一則，放在畫面中間。index 是全部裡面的第幾則。 */
  async function reveal(index: number, id: string): Promise<void> {
    span.include(index)
    top.value = 0
    await nextTick()
    scroller.value?.querySelector(`[data-message="${id}"]`)?.scrollIntoView({ block: 'center' })
    if (scroller.value) onScroll(scroller.value)
  }
  function onScroll(el: HTMLElement): void {
    const under = el.scrollHeight - el.scrollTop - el.clientHeight
    // 往下捲到這一段的盡頭，接著畫更新的。
    if (under < AHEAD && !span.atEnd()) span.newer()
    const following = near(el) && span.atEnd()
    away.value = !following && (!span.atEnd() || under > el.clientHeight)
    top.value = following ? BOTTOM : el.scrollTop
    if (!following) span.hold()
    if (el.scrollTop < AHEAD && start.value > 0) void older(el)
  }
  useFollow(scroller, top, onScroll)
  /** 還跟著最新的走才往下捲；讀資料的時候往上翻了就不拉回來。 */
  const settle = async (): Promise<void> => { if (top.value === BOTTOM) await toBottom() }
  const keep = (change: () => Promise<unknown>): Promise<void> => change().then(settle)
  return { start, end, away, toBottom, reveal, settle, keep }
}
