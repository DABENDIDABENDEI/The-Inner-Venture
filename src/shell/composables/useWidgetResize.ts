// 拖組件右下角改尺寸（編輯模式）。手指還沒放開，組件就換成最接近的尺寸，格子即時重排；被取消時放回原本的尺寸。
// 桌面是欄位格子，不是自由畫布：寬度只有「半排（2 欄）」和「整排」，高度是 1／2／4 列。
import { ref } from 'vue'
import type { WidgetSize } from '@/core/feature'
import { setItemSize } from '../layout/layoutStore'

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
}

const rowHeight = (g: Geometry, rows: number): number => (rows === 1 ? g.rowH * 0.8 : rows * g.rowH)

/**
 * 依手指移動了多少挑尺寸。往右拉超過半個半排就變整排、往左拉回來就變半排；
 * 右邊那一格的半排組件右邊沒有空間，所以只要往右拉一點點就算。高度挑最接近的列數。
 */
export function pickSize(sizes: WidgetSize[], current: WidgetSize, g: Geometry, dx: number, dy: number): WidgetSize {
  const halfW = 2 * g.colW + g.gap
  const wasFull = SPAN[current].full
  const growAt = Math.min(halfW / 2, Math.max(12, g.room * 0.6))
  const wantFull = wasFull ? dx > -halfW / 2 : dx > growAt
  const h = g.h + dy
  const byHeight = (list: WidgetSize[]) => [...list].sort((a, b) => Math.abs(rowHeight(g, SPAN[a].rows) - h) - Math.abs(rowHeight(g, SPAN[b].rows) - h))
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
  const colW = (box.width - gap * (cols - 1)) / cols
  const r = slot.getBoundingClientRect()
  // 半排的組件差不多是正方形，所以一列高就抓「兩欄加一個欄距」的一半。
  return { colW, gap, rowH: (2 * colW + gap) / 2, w: r.width, h: r.height, room: Math.max(0, window.innerWidth - x) }
}

/** 有沒有任何組件正在被拉尺寸（拉的時候先不要把東西擠到下一頁）。 */
export const resizing = ref(false)

export function useWidgetResize(key: () => string, sizes: () => WidgetSize[], current: () => WidgetSize) {
  const active = ref(false)
  function onPointerdown(e: PointerEvent): void {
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
    const stop = new AbortController()
    const finish = (ok: boolean) => {
      if (!ok) setItemSize(key(), from)
      active.value = false
      resizing.value = false
      stop.abort()
    }
    handle.addEventListener('pointermove', (m) => {
      const next = pickSize(sizes(), from, g, m.clientX - e.clientX, m.clientY - e.clientY)
      if (next !== current()) setItemSize(key(), next)
    }, { signal: stop.signal })
    handle.addEventListener('pointerup', () => finish(true), { signal: stop.signal })
    handle.addEventListener('pointercancel', () => finish(false), { signal: stop.signal })
    handle.addEventListener('touchmove', (t) => t.cancelable && t.preventDefault(), { signal: stop.signal, passive: false })
  }
  return { active, onPointerdown }
}
