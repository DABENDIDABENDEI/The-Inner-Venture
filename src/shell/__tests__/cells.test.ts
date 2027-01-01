// 手機桌面的格子：自由擺放、留空格、互換、插入、讓位。
import { describe, expect, it } from 'vitest'
import { arrange, closeBlank, put, seat, tracksOf, type Board, type Box } from '../layout/cells'

const icon = (key: string, at?: [number, number]): Box => ({ key, w: 1, h: 1, at: at && { c: at[0], r: at[1] } })
const half = (key: string, at?: [number, number]): Box => ({ ...icon(key, at), w: 2, h: 2 })
const full = (key: string, at?: [number, number]): Box => ({ ...icon(key, at), w: 4 })
const at = (b: Board | undefined, key: string) => { const s = b?.get(key); return s && [s.c, s.r] }
const overlap = (b: Board) => { const seen = new Set<string>(); for (const s of b.values()) for (let c = s.c; c < s.c + s.w; c++) for (let r = s.r; r < s.r + s.h; r++) { const id = `${c},${r}`; if (seen.has(id)) return true; seen.add(id) } return false }

describe('排出一頁', () => {
  it('沒擺過的頁照順序排，半排組件旁邊可以疊兩排圖示', () => {
    const b = arrange([half('w'), icon('a'), icon('b'), icon('c'), icon('d'), icon('e')], 4)
    expect(['a', 'b', 'c', 'd', 'e'].map((k) => at(b, k))).toEqual([[2, 0], [3, 0], [2, 1], [3, 1], [0, 2]])
  })
  it('擺過的照位置，新加的補進第一個空位；欄數變少放不下時重新找位置', () => {
    const boxes = [icon('a', [0, 0]), icon('b', [4, 0]), icon('c')]
    expect(at(arrange(boxes, 5), 'b')).toEqual([4, 0])
    const four = arrange(boxes, 4)
    expect([at(four, 'b'), at(four, 'c')]).toEqual([[1, 0], [2, 0]])
  })
})

describe('放到某一格', () => {
  const page = arrange([half('w'), half('v'), icon('a'), icon('b'), icon('c'), icon('d'), icon('e')], 4)
  it('空格直接放，其他都不動', () => {
    const b = put(page, 'b', { w: 1, h: 1 }, { c: 2, r: 3 }, 4)!
    expect(at(b, 'b')).toEqual([2, 3])
    for (const k of ['w', 'v', 'a', 'c', 'd', 'e']) expect(at(b, k)).toEqual(at(page, k))
  })
  it('有一樣大的就互換', () => {
    const b = put(page, 'a', { w: 1, h: 1 }, { c: 3, r: 2 }, 4)!
    expect([at(b, 'a'), at(b, 'd'), at(b, 'b')]).toEqual([[3, 2], [0, 2], [1, 2]])
    const w = put(page, 'w', { w: 2, h: 2 }, { c: 1, r: 0 }, 4)!
    expect([at(w, 'w'), at(w, 'v')]).toEqual([[2, 0], [0, 0]])
  })
  it('組件和四個圖示整塊互換', () => {
    const b = arrange([half('w', [0, 0]), icon('a', [2, 2]), icon('b', [3, 2]), icon('c', [2, 3])], 4)
    const next = put(b, 'w', { w: 2, h: 2 }, { c: 2, r: 2 }, 4)!
    expect([at(next, 'w'), at(next, 'a'), at(next, 'b'), at(next, 'c')]).toEqual([[2, 2], [0, 0], [1, 0], [0, 1]])
  })
  it('圖示壓在組件上時不放', () => expect(put(page, 'a', { w: 1, h: 1 }, { c: 0, r: 0 }, 4)).toBeUndefined())
  it('只移一欄時，被佔到的圖示補到空出來的地方', () => {
    const b = put(arrange([half('w', [0, 0]), icon('a', [2, 0]), icon('b', [2, 1]), icon('c', [3, 0]), icon('d', [3, 1])], 4), 'w', { w: 2, h: 2 }, { c: 1, r: 0 }, 4)!
    expect([at(b, 'w'), at(b, 'a'), at(b, 'b'), at(b, 'c')]).toEqual([[1, 0], [0, 0], [0, 1], [3, 0]])
  })
  it('整排的往下拖插在後面、往上拖插在前面，不切開半排組件', () => {
    const b = arrange([full('f'), half('w'), half('v'), icon('a')], 4)
    const down = put(b, 'f', { w: 4, h: 1 }, { c: 0, r: 2 }, 4)!
    expect([at(down, 'w'), at(down, 'f'), at(down, 'a')]).toEqual([[0, 0], [0, 2], [0, 3]])
    const up = put(down, 'f', { w: 4, h: 1 }, { c: 0, r: 1 }, 4)!
    expect([at(up, 'f'), at(up, 'w'), at(up, 'a')]).toEqual([[0, 0], [0, 1], [0, 3]])
  })
  it('拉成整排時旁邊的往下移，怎麼放都不會疊在一起', () => {
    const b = put(page, 'w', { w: 4, h: 1 }, { c: 0, r: 0 }, 4)!
    expect([at(b, 'w'), at(b, 'v')]).toEqual([[0, 0], [2, 1]])
    for (const k of page.keys()) {
      for (let i = 0; i < 24; i++) {
        const next = put(page, k, page.get(k)!, { c: i % 4, r: Math.floor(i / 4) }, 4)
        if (next) { expect(next.size).toBe(page.size); expect(overlap(next)).toBe(false) }
      }
    }
  })
})

describe('新來的和放不下', () => {
  it('圖示補空位，組件沒有空位時放最上面', () => {
    const b = arrange([icon('a', [0, 0]), icon('b', [2, 0])], 4)
    expect(at(seat(b, 'n', { w: 1, h: 1 }, 4), 'n')).toEqual([1, 0])
    const w = seat(b, 'n', { w: 2, h: 2 }, 4)
    expect([at(w, 'n'), at(w, 'a')]).toEqual([[0, 0], [0, 2]])
  })
  it('先收掉空白列', () => {
    const b = closeBlank(arrange([icon('a', [0, 0]), icon('b', [1, 2])], 4))!
    expect(at(b, 'b')).toEqual([1, 1])
    expect(closeBlank(b)).toBeUndefined()
  })
  it('列的種類', () => {
    expect(tracksOf(arrange([half('w'), half('v'), icon('a', undefined), full('f')], 4)).join('')).toBe('hhaa')
    expect(tracksOf(arrange([half('w', [0, 0]), icon('a', [2, 0]), icon('b', [0, 3])], 4)).join('')).toBe('ahea')
  })
})
