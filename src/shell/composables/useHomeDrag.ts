// 桌面拖動換位置：編輯模式下按住 App 或組件拖到別的位置，放開就存起來。
// 長按進入編輯後手指不放，直接拖也可以。拖到螢幕左右邊緣停一下，會換到隔壁那一頁。
import { nextTick, onBeforeUnmount, onMounted, ref, type Ref } from 'vue'
import { itemKey, layout } from '../layout/layoutStore'

const START_PX = 6
const EDGE_PX = 28
const EDGE_WAIT_MS = 550
const ITEM = '.page [data-home-key]'

interface Drag {
  key: string
  el: HTMLElement
  id: number
  sx: number
  sy: number
  x: number
  y: number
  grabX: number
  grabY: number
  tx: number
  ty: number
  started: boolean
  lastTarget: string | null
}

interface Ctx {
  editing: Ref<boolean>
  pager: Ref<HTMLElement | null>
  active: Ref<number>
  goTo: (i: number) => void
  draggingKey: Ref<string | null>
  drag: Drag | null
  edgeTimer: number
  justDropped: boolean
}

function pageIndexOf(key: string): number {
  return layout.pages.findIndex((p) => p.items.some((it) => itemKey(it) === key))
}

/** 把 key 移到 target 的位置；target 為 null 時放到那一頁的最後。 */
export function moveItem(key: string, pageIndex: number, target: string | null): void {
  const from = pageIndexOf(key)
  const to = layout.pages[pageIndex]
  if (from < 0 || !to) return
  const src = layout.pages[from].items
  const [item] = src.splice(src.findIndex((it) => itemKey(it) === key), 1)
  const at = target ? to.items.findIndex((it) => itemKey(it) === target) : -1
  to.items.splice(at < 0 ? to.items.length : at, 0, item)
}

/** 讓被拖的那一格跟著手指：它在格子裡的位置會因為換位而改變，所以每次都重新算。 */
function place(d: Drag | null): void {
  if (!d) return
  const zoom = (d.el as HTMLElement & { currentCSSZoom?: number }).currentCSSZoom ?? 1
  const r = d.el.getBoundingClientRect()
  d.tx = (d.x - d.grabX - (r.left - d.tx * zoom)) / zoom
  d.ty = (d.y - d.grabY - (r.top - d.ty * zoom)) / zoom
  d.el.style.translate = `${d.tx}px ${d.ty}px`
}

function hover(d: Drag): void {
  const under = document.elementFromPoint(d.x, d.y)?.closest<HTMLElement>(ITEM)
  const target = under?.dataset.homeKey ?? null
  if (!target || target === d.key || target === d.lastTarget) return
  d.lastTarget = target
  moveItem(d.key, pageIndexOf(target), target)
  void nextTick(() => place(d))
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
  if (!dir || next < 0 || next >= layout.pages.length) return clearEdge(c)
  if (c.edgeTimer) return
  c.edgeTimer = window.setTimeout(() => {
    c.edgeTimer = 0
    if (c.drag !== d) return
    moveItem(d.key, next, null)
    d.lastTarget = null
    c.goTo(next)
    window.setTimeout(() => place(d), 380)
  }, EDGE_WAIT_MS)
}

function start(c: Ctx, e: PointerEvent): void {
  if (!e.isPrimary || e.button !== 0 || !(e.target instanceof Element) || e.target.closest('.minus')) return
  const el = e.target.closest<HTMLElement>(ITEM)
  if (!el?.dataset.homeKey) return
  const r = el.getBoundingClientRect()
  c.drag = {
    key: el.dataset.homeKey, el, id: e.pointerId, sx: e.clientX, sy: e.clientY, x: e.clientX, y: e.clientY,
    grabX: e.clientX - r.left, grabY: e.clientY - r.top, tx: 0, ty: 0, started: false, lastTarget: null,
  }
}

function move(c: Ctx, e: PointerEvent): void {
  const d = c.drag
  if (!d || e.pointerId !== d.id) return
  d.x = e.clientX
  d.y = e.clientY
  const dist = Math.hypot(d.x - d.sx, d.y - d.sy)
  if (!d.started) {
    // 還沒進編輯就移動了：是在滑頁面，不是拖圖示。
    if (!c.editing.value) {
      if (dist > 12) c.drag = null
      return
    }
    if (dist < START_PX) return
    d.started = true
    d.el.dataset.dragging = 'true'
    c.draggingKey.value = d.key
  }
  place(d)
  hover(d)
  edge(c, d)
}

function end(c: Ctx, e: PointerEvent): void {
  const d = c.drag
  if (!d || e.pointerId !== d.id) return
  c.drag = null
  clearEdge(c)
  if (!d.started) return
  d.el.style.translate = ''
  delete d.el.dataset.dragging
  c.draggingKey.value = null
  c.justDropped = true
  window.setTimeout(() => { c.justDropped = false }, 0)
}

function listen(c: Ctx, signal: AbortSignal): void {
  window.addEventListener('pointermove', (e) => move(c, e), { signal })
  window.addEventListener('pointerup', (e) => end(c, e), { signal })
  window.addEventListener('pointercancel', (e) => end(c, e), { signal })
  // 長按時瀏覽器已經準備好橫向捲動頁面；開始拖以後擋掉捲動，手指才不會被頁面搶走。
  window.addEventListener('touchmove', (e) => {
    if (c.drag && c.editing.value && e.cancelable) e.preventDefault()
  }, { signal, passive: false })
  // 拖完放開時不要順便打開自訂外觀。
  window.addEventListener('click', (e) => {
    if (!c.justDropped) return
    e.preventDefault()
    e.stopPropagation()
  }, { signal, capture: true })
}

export function useHomeDrag(editing: Ref<boolean>, pager: Ref<HTMLElement | null>, active: Ref<number>, goTo: (i: number) => void) {
  const c: Ctx = { editing, pager, active, goTo, draggingKey: ref(null), drag: null, edgeTimer: 0, justDropped: false }
  const controller = new AbortController()
  onMounted(() => listen(c, controller.signal))
  onBeforeUnmount(() => {
    controller.abort()
    clearEdge(c)
  })
  return { draggingKey: c.draggingKey, onPointerdown: (e: PointerEvent) => start(c, e) }
}
