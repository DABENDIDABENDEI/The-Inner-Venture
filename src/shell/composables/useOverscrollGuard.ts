import { onMounted, onBeforeUnmount } from 'vue'

// iOS Safari 會把「沒東西可捲」或「已經捲到底」的拖曳交給整份文件：整頁跟著手指移動、回彈，
// 拉到頂還會觸發下拉重新整理。CSS 的 overscroll-behavior 擋不住內容本身不夠長的區塊，
// 所以在每次手勢的第一個 touchmove 判斷：手指下方有沒有元素還能往這個方向捲，沒有就取消預設行為。
const exempt = 'input[type=range],select,canvas,[role=slider],[data-gesture-lock],[data-overscroll-allow]'

function canScroll(el: Element, dx: number, dy: number): boolean {
  const s = getComputedStyle(el)
  if (Math.abs(dy) >= Math.abs(dx)) {
    if (el.scrollHeight <= el.clientHeight + 1 || !/auto|scroll/.test(s.overflowY)) return false
    // 手指往下拖（dy > 0）是要看上面的內容。
    return dy > 0 ? el.scrollTop > 0 : el.scrollTop + el.clientHeight < el.scrollHeight - 1
  }
  if (el.scrollWidth <= el.clientWidth + 1 || !/auto|scroll/.test(s.overflowX)) return false
  const left = Math.abs(el.scrollLeft)
  const rtl = s.direction === 'rtl'
  const towardStart = rtl ? dx < 0 : dx > 0
  return towardStart ? left > 0 : left + el.clientWidth < el.scrollWidth - 1
}

export function shouldBlock(target: EventTarget | null, dx: number, dy: number): boolean {
  if (!(target instanceof Element) || (!dx && !dy)) return false
  if (target.closest(exempt)) return false
  for (let el: Element | null = target; el && el !== document.body; el = el.parentElement) {
    if (canScroll(el, dx, dy)) return false
  }
  return true
}

export function useOverscrollGuard() {
  const controller = new AbortController()
  let x = 0
  let y = 0
  let target: EventTarget | null = null
  let decided = false
  let block = false

  onMounted(() => {
    const options = { signal: controller.signal }
    document.addEventListener('touchstart', (e) => {
      decided = false
      block = false
      if (e.touches.length !== 1) {
        decided = true
        return
      }
      x = e.touches[0].clientX
      y = e.touches[0].clientY
      target = e.target
    }, { ...options, passive: true })
    document.addEventListener('touchmove', (e) => {
      if (!decided) {
        // 兩指縮放、或已有其他手勢（像滑動返回）接手時不插手。
        if (e.touches.length !== 1 || e.defaultPrevented || !e.cancelable) {
          decided = true
          return
        }
        const dx = e.touches[0].clientX - x
        const dy = e.touches[0].clientY - y
        // 移動太少時方向還不準，先等一下（iOS 也要拖過一小段才開始捲動）。
        if (Math.hypot(dx, dy) < 4) return
        decided = true
        block = !window.getSelection()?.toString() && shouldBlock(target, dx, dy)
      }
      if (block && e.cancelable) e.preventDefault()
    }, { ...options, passive: false })
  })
  onBeforeUnmount(() => controller.abort())
}
