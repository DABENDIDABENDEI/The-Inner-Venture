// 桌面拖動換位置：編輯模式下按住 App 或組件拖到別的位置，放開就存起來。
// 長按進入編輯後手指不放，直接拖也可以。拖到螢幕左右邊緣停一下，會換到隔壁那一頁。
// 跟著手指的是一個複製出來的「影子」，放在整個主畫面最上層；原本那一格留在格子裡當空位、跟著換位
// （空位的樣子由 HomeGrid 依 draggingKey 標上 data-dragging）。
// 這樣影子不會被頁面裁掉，也不會因為格子重排而亂跳。
import { nextTick, onBeforeUnmount, onMounted, ref, type Ref } from 'vue'
import { addPage, itemKey, layout } from '../layout/layoutStore'

const START_PX = 6
const EDGE_PX = 28
const EDGE_WAIT_MS = 550
const ITEM = '.page [data-home-key]'
/** 換位後其他格子滑到新位置的時間；滑完前不判斷手指下是哪一格，免得在滑動中的格子上連續換位。 */
const SLIDE_MS = 200
const SETTLE_MS = 220
/** 頁面上設定的尺寸變數；影子不在頁面裡，要從原本那一格抄過去才會一樣大。 */
const COPY_VARS = ['--icon-size', '--requested-icon', '--widget-zoom', '--widget-pad', '--square-height']

interface Drag {
  key: string
  id: number
  sx: number
  sy: number
  x: number
  y: number
  grabX: number
  grabY: number
  started: boolean
  lastTarget: string | null
  ghost: HTMLElement | null
  /** 掛在手指一開始按到的元素上的監聽；放開或取消時一起拿掉。 */
  touch: AbortController
  /** 開始拖之前在哪一頁、第幾格：拖動被取消時放回去。 */
  fromPage: number
  fromIndex: number
  /** 一幀只更新一次（手指移動事件很密，每個都處理會卡）。 */
  frame: number
  settleUntil: number
  /** 影子所在的主畫面在螢幕上的位置和縮放；開始拖時量一次就好。 */
  box: { left: number; top: number; z: number } | null
}

interface Ctx {
  editing: Ref<boolean>
  pager: Ref<HTMLElement | null>
  active: Ref<number>
  goTo: (i: number, smooth?: boolean) => void
  draggingKey: Ref<string | null>
  drag: Drag | null
  edgeTimer: number
  justDropped: boolean
}

function pageIndexOf(key: string): number {
  return layout.pages.findIndex((p) => p.items.some((it) => itemKey(it) === key))
}

/**
 * 把 key 移到 target 的位置；target 為 null 時放到那一頁的最後。
 * 同一頁往後拖時放在 target 後面，往前拖時放在 target 前面：被拖的那一格會剛好佔到 target 原本的位置。
 */
export function moveItem(key: string, pageIndex: number, target: string | null): void {
  const from = pageIndexOf(key)
  const to = layout.pages[pageIndex]
  if (from < 0 || !to) return
  const src = layout.pages[from].items
  const oldAt = src.findIndex((it) => itemKey(it) === key)
  const forward = from === pageIndex && target !== null && to.items.findIndex((it) => itemKey(it) === target) > oldAt
  const [item] = src.splice(oldAt, 1)
  const at = target ? to.items.findIndex((it) => itemKey(it) === target) : -1
  to.items.splice(at < 0 ? to.items.length : at + (forward ? 1 : 0), 0, item)
}

/** 格子裡目前代表這一項的元素（換頁、長按進入編輯時元素會換成新的）。 */
function slotOf(c: Ctx, key: string): HTMLElement | null {
  return c.pager.value?.querySelector<HTMLElement>(`[data-home-key="${CSS.escape(key)}"]`) ?? null
}

function makeGhost(c: Ctx, d: Drag): void {
  const slot = slotOf(c, d.key)
  const host = c.pager.value?.parentElement
  if (!slot || !host) return
  const ghost = slot.cloneNode(true) as HTMLElement
  const css = getComputedStyle(slot)
  for (const v of COPY_VARS) {
    const value = css.getPropertyValue(v)
    if (value) ghost.style.setProperty(v, value)
  }
  ghost.removeAttribute('data-home-key')
  ghost.removeAttribute('data-dragging')
  ghost.dataset.ghost = 'true'
  ghost.setAttribute('aria-hidden', 'true')
  ghost.inert = true
  ghost.style.width = `${slot.offsetWidth}px`
  ghost.style.height = `${slot.offsetHeight}px`
  host.append(ghost)
  // 主畫面可能被「介面大小」縮放，所以要把螢幕座標換回主畫面自己的座標。
  const box = host.getBoundingClientRect()
  d.box = { left: box.left, top: box.top, z: host.offsetWidth ? box.width / host.offsetWidth : 1 }
  d.ghost = ghost
  placeGhost(d)
}

/** 影子跟著手指：只改 translate，不觸發重新排版（用 translate 不用 transform，才不會被放大的 scale 一起放大位移）。 */
function placeGhost(d: Drag): void {
  if (!d.ghost || !d.box) return
  const { left, top, z } = d.box
  d.ghost.style.translate = `${(d.x - d.grabX - left) / z}px ${(d.y - d.grabY - top) / z}px`
}

/** 換位：先記下每一格的位置，換完以後讓它們從舊位置滑到新位置，而不是瞬間跳過去。 */
function moveWithSlide(d: Drag, pageIndex: number, target: string | null): void {
  d.settleUntil = performance.now() + SETTLE_MS
  const page = document.querySelector(`.page[data-page="${layout.pages[pageIndex]?.id}"]`)
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  const before = new Map<string, DOMRect>()
  if (page && !reduce) for (const el of page.querySelectorAll<HTMLElement>('[data-home-key]')) before.set(el.dataset.homeKey ?? '', el.getBoundingClientRect())
  moveItem(d.key, pageIndex, target)
  if (!before.size) return
  void nextTick(() => {
    const z = d.box?.z ?? 1
    for (const el of page?.querySelectorAll<HTMLElement>('[data-home-key]') ?? []) {
      const old = before.get(el.dataset.homeKey ?? '')
      if (!old) continue
      const now = el.getBoundingClientRect()
      const dx = (old.left - now.left) / z
      const dy = (old.top - now.top) / z
      if (Math.abs(dx) < 1 && Math.abs(dy) < 1) continue
      el.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], { duration: SLIDE_MS, easing: 'ease-out' })
    }
  })
}

/** 手指停在最後一項後面的空白處：放到這一頁的最後。 */
function overTail(d: Drag): number {
  const page = document.elementFromPoint(d.x, d.y)?.closest<HTMLElement>('.page')
  const items = page?.querySelectorAll<HTMLElement>('[data-home-key]')
  const last = items?.[items.length - 1]
  if (!page || !last || last.dataset.homeKey === d.key) return -1
  const r = last.getBoundingClientRect()
  const after = d.y > r.bottom || (d.y > r.top && d.x > r.right)
  return after ? layout.pages.findIndex((p) => p.id === page.dataset.page) : -1
}

function hover(d: Drag): void {
  const under = document.elementFromPoint(d.x, d.y)?.closest<HTMLElement>(ITEM)
  const target = under?.dataset.homeKey ?? null
  if (!target || target === d.key) {
    // 回到自己或空白處以後，才可以再換到剛剛那一格（避免在兩格交界來回跳）。
    d.lastTarget = null
    const tail = target ? -1 : overTail(d)
    if (tail >= 0) moveWithSlide(d, tail, null)
    return
  }
  if (target === d.lastTarget) return
  d.lastTarget = target
  moveWithSlide(d, pageIndexOf(target), target)
}

function clearEdge(c: Ctx): void {
  clearTimeout(c.edgeTimer)
  c.edgeTimer = 0
}

function edge(c: Ctx, d: Drag): void {
  const box = c.pager.value?.getBoundingClientRect()
  if (!box) return
  const dir = d.x < box.left + EDGE_PX ? -1 : d.x > box.right - EDGE_PX ? 1 : 0
  const next = c.active.value + dir
  // 最後一頁再往右：那一頁除了自己還有別的東西，就加一頁新的（空白頁不再往右加）。
  const canAdd = dir === 1 && next === layout.pages.length && layout.pages[c.active.value]?.items.some((it) => itemKey(it) !== d.key)
  if (!dir || next < 0 || (next >= layout.pages.length && !canAdd)) return clearEdge(c)
  if (c.edgeTimer) return
  c.edgeTimer = window.setTimeout(() => {
    c.edgeTimer = 0
    if (c.drag !== d) return
    if (next >= layout.pages.length) addPage()
    moveItem(d.key, next, null)
    d.lastTarget = null
    void nextTick(() => c.goTo(next))
  }, EDGE_WAIT_MS)
}

function start(c: Ctx, e: PointerEvent): void {
  if (!e.isPrimary || e.button !== 0 || !(e.target instanceof Element) || e.target.closest('.minus, [data-part=resize-handle]')) return
  const el = e.target.closest<HTMLElement>(ITEM)
  if (!el?.dataset.homeKey) return
  const key = el.dataset.homeKey
  const fromPage = pageIndexOf(key)
  if (fromPage < 0) return
  const fromIndex = layout.pages[fromPage].items.findIndex((it) => itemKey(it) === key)
  const r = el.getBoundingClientRect()
  // 長按進入編輯時圖示會重新產生，原本按到的元素就離開畫面了，它的觸控事件不會再傳到 window。
  // 所以直接在它身上擋捲動，不然瀏覽器會把這次觸控當成滑頁面，拖到一半被取消。
  const touch = new AbortController()
  e.target.addEventListener('touchmove', (t) => {
    if (c.editing.value && t.cancelable) t.preventDefault()
  }, { signal: touch.signal, passive: false })
  c.drag = {
    key, id: e.pointerId, sx: e.clientX, sy: e.clientY, x: e.clientX, y: e.clientY,
    grabX: e.clientX - r.left, grabY: e.clientY - r.top, started: false, lastTarget: null, ghost: null,
    touch, fromPage, fromIndex, frame: 0, settleUntil: 0, box: null,
  }
}

function move(c: Ctx, e: PointerEvent): void {
  const d = c.drag
  if (!d || e.pointerId !== d.id) return
  d.x = e.clientX
  d.y = e.clientY
  if (!d.started) {
    const dist = Math.hypot(d.x - d.sx, d.y - d.sy)
    // 還沒進編輯就移動了：是在滑頁面，不是拖圖示。
    if (!c.editing.value) {
      if (dist > 12) end(c, e)
      return
    }
    if (dist < START_PX) return
    d.started = true
    c.pager.value?.setPointerCapture?.(d.id)
    c.draggingKey.value = d.key
    makeGhost(c, d)
  }
  if (!d.frame) d.frame = requestAnimationFrame(() => step(c, d))
}

function step(c: Ctx, d: Drag): void {
  d.frame = 0
  if (c.drag !== d) return
  placeGhost(d)
  if (performance.now() >= d.settleUntil) hover(d)
  edge(c, d)
}

/** 拖動被取消（不是手指放開）：放回原本的頁和位置。 */
function restore(c: Ctx, d: Drag): void {
  const from = pageIndexOf(d.key)
  if (from < 0) return
  const src = layout.pages[from].items
  const [item] = src.splice(src.findIndex((it) => itemKey(it) === d.key), 1)
  layout.pages[d.fromPage].items.splice(d.fromIndex, 0, item)
  c.goTo(d.fromPage, false)
}

function end(c: Ctx, e?: PointerEvent): void {
  const d = c.drag
  if (!d || (e && e.pointerId !== d.id)) return
  d.touch.abort()
  cancelAnimationFrame(d.frame)
  c.drag = null
  clearEdge(c)
  if (!d.started) return
  if (e?.type !== 'pointerup') restore(c, d)
  d.ghost?.remove()
  c.draggingKey.value = null
  c.justDropped = true
  window.setTimeout(() => { c.justDropped = false }, 0)
}

function listen(c: Ctx, signal: AbortSignal): void {
  window.addEventListener('blur', () => end(c), { signal })
  window.addEventListener('pointermove', (e) => move(c, e), { signal })
  window.addEventListener('pointerup', (e) => end(c, e), { signal })
  window.addEventListener('pointercancel', (e) => end(c, e), { signal })
  // 拖完放開時不要順便打開自訂外觀。
  window.addEventListener('click', (e) => {
    if (!c.justDropped) return
    e.preventDefault()
    e.stopPropagation()
  }, { signal, capture: true })
}

export function useHomeDrag(editing: Ref<boolean>, pager: Ref<HTMLElement | null>, active: Ref<number>, goTo: (i: number, smooth?: boolean) => void) {
  const c: Ctx = { editing, pager, active, goTo, draggingKey: ref(null), drag: null, edgeTimer: 0, justDropped: false }
  const controller = new AbortController()
  onMounted(() => listen(c, controller.signal))
  onBeforeUnmount(() => {
    controller.abort()
    end(c)
  })
  return { draggingKey: c.draggingKey, onPointerdown: (e: PointerEvent) => start(c, e) }
}
