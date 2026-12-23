// 拖動時跟著手指的影子：從原本那一格複製出來，放在主畫面最上層。

export interface Ghosted {
  key: string
  x: number
  y: number
  grabX: number
  grabY: number
  ghost: HTMLElement | null
  /** 影子所在的主畫面在螢幕上的位置和縮放；開始拖時量一次就好。 */
  box: { left: number; top: number; z: number } | null
}

/** 頁面上設定的尺寸變數；影子不在頁面裡，要從原本那一格抄過去才會一樣大。 */
const COPY_VARS = ['--icon-size', '--requested-icon', '--widget-zoom', '--widget-pad', '--square-height', '--quote-size']
const LIFT = 1.03
const SCROLL_EDGE = 44

export function makeGhost(area: HTMLElement | null, d: Ghosted): void {
  // 用鍵找：換頁、長按進入編輯時元素會換成新的。
  const slot = area?.querySelector<HTMLElement>(`[data-home-key="${CSS.escape(d.key)}"]`)
  const host = area?.parentElement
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
export function placeGhost(d: Ghosted): void {
  if (!d.ghost || !d.box) return
  const { left, top, z } = d.box
  d.ghost.style.translate = `${(d.x - d.grabX - left) / z}px ${(d.y - d.grabY - top) / z}px`
}

/** 拖進比較窄的側邊欄時，影子以手指為中心縮到放得下的寬度；拖回來就恢復。 */
export function fitGhost(d: Ghosted, page: Element | null): void {
  if (!d.ghost || !d.box || !(page instanceof HTMLElement)) return
  const { z } = d.box
  const fit = page.dataset.page === 'side' ? Math.min(LIFT, page.clientWidth / d.ghost.offsetWidth) : LIFT
  d.ghost.style.transformOrigin = `${d.grabX / z}px ${d.grabY / z}px`
  d.ghost.style.scale = String(fit)
}

/** 手指停在可捲區域的上下邊緣時慢慢捲，才拖得到看不見的地方。回傳有沒有捲動。 */
export function autoScroll(d: Ghosted): boolean {
  const el = document.elementFromPoint(d.x, d.y)?.closest<HTMLElement>('[data-drag-scroll]')
  if (!el) return false
  const r = el.getBoundingClientRect()
  const by = d.y < r.top + SCROLL_EDGE ? -7 : d.y > r.bottom - SCROLL_EDGE ? 7 : 0
  const before = el.scrollTop
  if (by) el.scrollTop += by
  return el.scrollTop !== before
}
