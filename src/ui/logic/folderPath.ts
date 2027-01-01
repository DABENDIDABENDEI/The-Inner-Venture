// 資料夾外框的線：面板上緣接著選中的分頁，右上角可以再接一個圓（放頭像），相接的地方都是圓的。座標以外框左上角為準。
export interface Box { x: number; y: number; w: number; h: number }
/** 選中的分頁：左邊、寬、上緣；下緣就是面板的上緣。 */
export interface Flap { x: number; w: number; y: number }
/** 右上角的圓：中心和半徑，右邊和面板的右邊切齊。 */
export interface Knob { x: number; y: number; r: number }
export interface Folder { box: Box; flap?: Flap; knob?: Knob; round: number }

/** 分頁的圓角，和相接處內凹的圓角。 */
const FLAP = 18
const INNER = 14
const n = (v: number): number => Math.round(v * 100) / 100

/** 分頁離面板的角不夠遠時，兩個圓角一起縮小；完全貼齊就都沒有，邊線直接上去。 */
function share(gap: number, round: number, inner = INNER): [number, number] {
  if (gap >= round + inner) return [round, inner]
  const part = Math.max(0, gap) / (round + inner)
  return [round * part, inner * part]
}

/** 圓和面板上緣中間補的那一段：從哪裡離開上緣、在圓上的哪一點接上、要不要走大半圈。 */
function joint({ x, y, r }: Knob, top: number): { from: number; at: [number, number]; large: 0 | 1 } {
  const rise = top - INNER - y
  const reach = Math.sqrt(Math.max(0, (r + INNER) ** 2 - rise ** 2))
  return { from: x - reach, at: [x - (reach * r) / (r + INNER), y + (rise * r) / (r + INNER)], large: rise > 0 ? 1 : 0 }
}

export function folderPath({ box: { x, y, w, h }, flap, knob, round }: Folder): string {
  const [right, bottom] = [x + w, y + h]
  const line: (string | number)[] = []
  const arc = (r: number, tx: number, ty: number, sweep: 0 | 1 = 1, large: 0 | 1 = 0): void => { if (r > 0) line.push('A', n(r), n(r), 0, large, sweep, n(tx), n(ty)); else line.push('L', n(tx), n(ty)) }
  const to = (tx: number, ty: number): void => { line.push('L', n(tx), n(ty)) }
  const link = knob && joint(knob, y)
  /** 分頁右邊還有多少空位；右邊是圓的話，到圓開始的地方為止。 */
  const [corner, after] = flap ? (link ? [0, Math.min(INNER, Math.max(0, link.from - flap.x - flap.w))] : share(right - flap.x - flap.w, round)) : [round, 0]
  const [start, before] = flap ? share(flap.x - x, round) : [round, 0]

  line.push('M', n(x), n(y + start))
  arc(start, x + start, y)
  if (flap) {
    const end = flap.x + flap.w
    to(flap.x - before, y)
    arc(before, flap.x, y - before, 0)
    to(flap.x, flap.y + FLAP)
    arc(FLAP, flap.x + FLAP, flap.y)
    to(end - FLAP, flap.y)
    arc(FLAP, end, flap.y + FLAP)
    to(end, y - after)
    arc(after, end + after, y, 0)
  }
  if (knob && link) {
    to(link.from, y)
    arc(INNER, link.at[0], link.at[1], 0)
    arc(knob.r, knob.x + knob.r, knob.y, 1, link.large)
  } else {
    to(right - corner, y)
    arc(corner, right, y + corner)
  }
  to(right, bottom - round)
  arc(round, right - round, bottom)
  to(x + round, bottom)
  arc(round, x, bottom - round)
  return `${line.join(' ')} Z`
}

/** 分頁從 a 滑到 b，走到 part（0～1）時在哪裡。 */
export const between = (a: Flap, b: Flap, part: number): Flap => ({ x: a.x + (b.x - a.x) * part, w: a.w + (b.w - a.w) * part, y: b.y })
