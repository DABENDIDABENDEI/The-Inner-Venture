// 桌面拖動換位置：編輯模式下按住 App 或組件拖到別的位置，放開就存起來。
// 長按進入編輯後手指不放，直接拖也可以。拖到螢幕左右邊緣停一下，會換到隔壁那一頁。
// 跟著手指的是一個複製出來的「影子」，放在整個主畫面最上層；原本那一格留在格子裡當空位、跟著換位
// （空位的樣子由 HomeGrid 依 draggingKey 標上 data-dragging）。
// 這樣影子不會被頁面裁掉，也不會因為格子重排而亂跳。
import { onBeforeUnmount, onMounted, ref, type Ref } from 'vue'
import { itemKey, layout } from '../layout/layoutStore'

const START_PX = 6
const EDGE_PX = 28
const EDGE_WAIT_MS = 550
const ITEM = '.page [data-home-key]'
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
  /** 手指一開始按到的元素：觸控事件會一直送到它身上，即使它已經被換掉、不在畫面上。 */
  origin: Element
  stopScroll: (e: Event) => void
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
  d.ghost = ghost
  placeGhost(c, d)
}

/** 影子跟著手指。主畫面可能被「介面大小」縮放，所以把螢幕座標換回主畫面自己的座標。 */
function placeGhost(c: Ctx, d: Drag): void {
  const host = c.pager.value?.parentElement
  if (!d.ghost || !host) return
  const box = host.getBoundingClientRect()
  const z = host.offsetWidth ? box.width / host.offsetWidth : 1
  d.ghost.style.left = `${(d.x - d.grabX - box.left) / z}px`
  d.ghost.style.top = `${(d.y - d.grabY - box.top) / z}px`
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
    if (tail >= 0) moveItem(d.key, tail, null)
    return
  }
  if (target === d.lastTarget) return
  d.lastTarget = target
  moveItem(d.key, pageIndexOf(target), target)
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
  }, EDGE_WAIT_MS)
}

function start(c: Ctx, e: PointerEvent): void {
  if (!e.isPrimary || e.button !== 0 || !(e.target instanceof Element) || e.target.closest('.minus')) return
  const el = e.target.closest<HTMLElement>(ITEM)
  if (!el?.dataset.homeKey) return
  const r = el.getBoundingClientRect()
  const stopScroll = (t: Event): void => {
    if (c.drag && c.editing.value && t.cancelable) t.preventDefault()
  }
  c.drag = {
    key: el.dataset.homeKey, id: e.pointerId, sx: e.clientX, sy: e.clientY, x: e.clientX, y: e.clientY,
    grabX: e.clientX - r.left, grabY: e.clientY - r.top, started: false, lastTarget: null, ghost: null,
    origin: e.target, stopScroll,
  }
  // 長按進入編輯時圖示會重新產生，原本按到的元素就離開畫面了，它的觸控事件不會再傳到 window。
  // 所以直接在它身上擋捲動，不然瀏覽器會把這次觸控當成滑頁面，拖到一半被取消。
  e.target.addEventListener('touchmove', stopScroll, { passive: false })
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
      if (dist > 12) {
        d.origin.removeEventListener('touchmove', d.stopScroll)
        c.drag = null
      }
      return
    }
    if (dist < START_PX) return
    d.started = true
    c.draggingKey.value = d.key
    makeGhost(c, d)
  }
  placeGhost(c, d)
  hover(d)
  edge(c, d)
}

function end(c: Ctx, e: PointerEvent): void {
  const d = c.drag
  if (!d || e.pointerId !== d.id) return
  c.drag = null
  clearEdge(c)
  d.origin.removeEventListener('touchmove', d.stopScroll)
  if (!d.started) return
  d.ghost?.remove()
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
    c.drag?.ghost?.remove()
  })
  return { draggingKey: c.draggingKey, onPointerdown: (e: PointerEvent) => start(c, e) }
}
