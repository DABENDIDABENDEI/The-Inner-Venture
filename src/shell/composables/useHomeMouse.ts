import { onBeforeUnmount, onMounted, type Ref } from 'vue'

/** 一次手勢（滾輪一格或觸控板一撥）算一頁：累積到這個量才換頁。 */
const WHEEL_STEP = 40
/** 換頁後滾輪安靜這麼久才算下一次手勢，避免觸控板慣性連翻好幾頁。 */
const QUIET_MS = 220

const SKIP = 'input,textarea,select,[contenteditable],[role=slider],[role=dialog]'

interface Opts {
  home: Ref<HTMLElement | null>
  pager: Ref<HTMLElement | null>
  active: Ref<number>
  count: () => number
  goTo: (i: number, smooth?: boolean) => void
  /** 拖動、開著面板時不處理滾輪。 */
  blocked: () => boolean
  editing: () => boolean
  enterEdit: () => void
}

/** target 到 stop 之間有沒有元素自己能直向捲動（含頁面本身內容過高）。 */
export function scrollsVertically(target: Element, stop: Element): boolean {
  for (let el: Element | null = target; el; el = el.parentElement) {
    const oy = getComputedStyle(el).overflowY
    if ((oy === 'auto' || oy === 'scroll') && el.scrollHeight > el.clientHeight + 1) return true
    if (el === stop) break
  }
  return false
}

function deltaPx(e: WheelEvent): number {
  if (e.deltaMode === 1) return e.deltaY * 16
  if (e.deltaMode === 2) return e.deltaY * 400
  return e.deltaY
}

/** 電腦滑鼠：滾輪換頁、桌面右鍵進入編輯。觸控不受影響。 */
export function useHomeMouse(o: Opts) {
  const controller = new AbortController()
  let acc = 0
  let lastWheel = 0

  function onWheel(e: WheelEvent): void {
    if (e.defaultPrevented || e.ctrlKey || e.shiftKey || e.metaKey || e.altKey || o.blocked()) return
    const pager = o.pager.value
    if (!pager || !(e.target instanceof Element)) return
    if (Math.abs(e.deltaX) >= Math.abs(e.deltaY)) return // 橫向撥動交給原生捲動
    const inPager = pager.contains(e.target)
    if (!inPager && !e.target.closest('[data-home-pager-control]')) return
    if (e.target.closest(SKIP) || (inPager && scrollsVertically(e.target, pager))) return
    e.preventDefault()
    const now = e.timeStamp || performance.now()
    const fresh = now - lastWheel > QUIET_MS
    lastWheel = now
    if (fresh) acc = 0
    // 已經翻過一頁：同一串滾輪（含觸控板慣性）都吃掉，直到安靜下來。
    if (acc === Infinity) return
    acc += deltaPx(e)
    if (Math.abs(acc) < WHEEL_STEP) return
    const base = o.active.value
    const next = Math.min(o.count() - 1, Math.max(0, base + Math.sign(acc)))
    acc = Infinity
    if (next === base) return
    o.goTo(next, false)
  }

  function onContextmenu(e: MouseEvent): void {
    const type = (e as PointerEvent).pointerType
    if (type && type !== 'mouse') return
    if (!(e.target instanceof Element) || e.target.closest(`${SKIP},[data-gesture-lock]`)) return
    const home = o.home.value
    if (!home || !home.contains(e.target)) return
    e.preventDefault()
    if (!o.editing()) o.enterEdit()
  }

  onMounted(() => {
    const home = o.home.value
    if (!home) return
    home.addEventListener('wheel', onWheel, { passive: false, signal: controller.signal })
  })
  onBeforeUnmount(() => controller.abort())
  return { onContextmenu }
}
