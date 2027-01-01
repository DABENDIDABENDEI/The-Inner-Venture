// 拖組件右下角改尺寸（編輯模式）。手指還沒放開，組件就換成最接近的尺寸，格子即時重排；被取消時放回原本的尺寸。
// 桌面是欄位格子，不是自由畫布：寬度只有「半排（2 欄）」和「整排」，高度是 1／2／4 列。
import { ref } from 'vue'
import type { WidgetSize } from '@/core/feature'
import { keepPages, resizeItem } from '../layout/cellStore'
import { setItemSize, surface } from '../layout/layoutStore'

interface Span { full: boolean; rows: number }
export const SPAN: Record<WidgetSize, Span> = {
  '2x2': { full: false, rows: 2 },
  '4x1': { full: true, rows: 1 },
  '4x2': { full: true, rows: 2 },
  '4x4': { full: true, rows: 4 },
}

export interface Geometry {
  /** 一欄寬、欄距、一列高（螢幕像素）。 */
  colW: number
  gap: number
  rowH: number
  /** 開始時組件的寬、高，以及右下角離螢幕右邊還有多少空間。 */
  w: number
  h: number
  room: number
  /** 半排、一列高各是多少；沒給就照手機的格子（半排 2 欄）算。 */
  halfW?: number
  /** 側邊欄：寬度固定，只看高度。 */
  column?: boolean
}

/** 側邊欄只有一種寬度，同樣高的尺寸只留一種（優先用整排的）。 */
export function sideSizes(sizes: WidgetSize[]): WidgetSize[] {
  const best = (rows: number) => sizes.filter((s) => SPAN[s].rows === rows).sort((a, b) => Number(SPAN[b].full) - Number(SPAN[a].full))[0]
  return [...new Set(sizes.map((s) => best(SPAN[s].rows)))]
}
/** 存著的尺寸在側邊欄用哪一種：挑一樣高的。 */
export const sideSize = (size: WidgetSize, sizes: WidgetSize[]): WidgetSize => sideSizes(sizes).find((s) => SPAN[s].rows === SPAN[size].rows) ?? size

const rowHeight = (g: Geometry, rows: number): number => (rows === 1 ? g.rowH * 0.8 : rows * g.rowH)

/**
 * 依手指移動了多少挑尺寸。往右拉超過半個半排就變整排、往左拉回來就變半排；
 * 右邊那一格的半排組件右邊沒有空間，所以只要往右拉一點點就算。高度挑最接近的列數。
 */
export function pickSize(sizes: WidgetSize[], current: WidgetSize, g: Geometry, dx: number, dy: number): WidgetSize {
  const halfW = g.halfW ?? 2 * g.colW + g.gap
  const wasFull = SPAN[current].full
  const growAt = Math.min(halfW / 2, Math.max(12, g.room * 0.6))
  const wantFull = wasFull ? dx > -halfW / 2 : dx > growAt
  const h = g.h + dy
  const byHeight = (list: WidgetSize[]) => [...list].sort((a, b) => Math.abs(rowHeight(g, SPAN[a].rows) - h) - Math.abs(rowHeight(g, SPAN[b].rows) - h))
  if (g.column) return byHeight(sizes)[0] ?? current
  const same = sizes.filter((s) => SPAN[s].full === wantFull)
  return byHeight(same.length ? same : sizes)[0] ?? current
}

function measure(slot: HTMLElement, x: number): Geometry | null {
  const grid = slot.parentElement
  if (!grid) return null
  const box = grid.getBoundingClientRect()
  const z = grid.offsetWidth ? box.width / grid.offsetWidth : 1
  const css = getComputedStyle(grid)
  const cols = css.gridTemplateColumns.split(' ').filter(Boolean).length || 4
  const gap = (parseFloat(css.columnGap) || 0) * z
  const r = slot.getBoundingClientRect()
  if (grid.dataset.page === 'side') return { colW: r.width, gap: 0, rowH: 80 * z, w: r.width, h: r.height, room: 0, column: true }
  const colW = (box.width - gap * (cols - 1)) / cols
  // 寬畫面右邊：半排佔幾欄寫在 --half，高度由格子決定，2 列組件的高就是兩格加一個間距。
  if (grid.dataset.board) {
    const row = parseFloat(css.gridAutoRows) * z
    const half = Number(css.getPropertyValue('--half')) || 3
    return { colW, gap, halfW: half * colW + (half - 1) * gap, rowH: row + gap / 2, w: r.width, h: r.height, room: Math.max(0, window.innerWidth - x) }
  }
  // 半排的組件差不多是正方形，所以一列高就抓「兩欄加一個欄距」的一半。
  return { colW, gap, rowH: (2 * colW + gap) / 2, w: r.width, h: r.height, room: Math.max(0, window.innerWidth - x) }
}

/** 有沒有任何組件正在被拉尺寸（拉的時候先不要把東西擠到下一頁）。 */
export const resizing = ref(false)

export function useWidgetResize(key: () => string, sizes: () => WidgetSize[], current: () => WidgetSize) {
  const active = ref(false)
  function onPointerdown(e: PointerEvent): void {
    if (e.button !== 0) return
    const handle = e.currentTarget as HTMLElement
    const slot = handle.closest<HTMLElement>('[data-home-key]')
    const g = slot && measure(slot, e.clientX)
    if (!g || !e.isPrimary) return
    e.preventDefault()
    e.stopPropagation()
    handle.setPointerCapture?.(e.pointerId)
    active.value = true
    resizing.value = true
    const from = current()
    const phone = surface.value === 'phone'
    const back = phone ? keepPages() : () => setItemSize(key(), from)
    // 每次都從原本的樣子重算，拉來拉去旁邊的東西才會回到原位。
    const change = (size: WidgetSize) => {
      if (!phone) return setItemSize(key(), size)
      back()
      if (size !== from) resizeItem(key(), size)
    }
    const stop = new AbortController()
    const finish = (ok: boolean) => {
      if (!ok) back()
      active.value = false
      resizing.value = false
      stop.abort()
    }
    handle.addEventListener('pointermove', (m) => {
      const next = pickSize(sizes(), from, g, m.clientX - e.clientX, m.clientY - e.clientY)
      if (next !== current()) change(next)
    }, { signal: stop.signal })
    handle.addEventListener('pointerup', () => finish(true), { signal: stop.signal })
    handle.addEventListener('pointercancel', () => finish(false), { signal: stop.signal })
    handle.addEventListener('touchmove', (t) => t.cancelable && t.preventDefault(), { signal: stop.signal, passive: false })
  }
  return { active, onPointerdown }
}
