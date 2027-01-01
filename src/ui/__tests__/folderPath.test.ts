import { describe, expect, it } from 'vitest'
import { between, folderPath } from '../logic/folderPath'

const box = { x: 0, y: 60, w: 300, h: 200 }
/** 每一段走到哪裡。 */
const stops = (path: string): number[][] => path.match(/[MLA][^MLAZ]*/g)!.map((x) => x.match(/-?[\d.]+/g)!.slice(-2).map(Number))
const inside = (path: string, { left = 0, right = 300, top = 0, bottom = 260 } = {}): boolean => stops(path).every(([x, y]) => x >= left - 0.01 && x <= right + 0.01 && y >= top - 0.01 && y <= bottom + 0.01)

describe('資料夾的外框', () => {
  it('沒有分頁就是圓角的長方形', () => {
    const path = folderPath({ box, round: 26 })
    expect(path.match(/A/g)).toHaveLength(4)
    expect(stops(path)[0]).toEqual([0, 86])
    expect(inside(path, { top: 60 })).toBe(true)
  })
  it('分頁貼著左邊：左上角直接上去；右邊內凹接到面板', () => {
    const path = folderPath({ box, round: 26, flap: { x: 0, w: 100, y: 14 } })
    expect(stops(path)[0]).toEqual([0, 60])
    expect(stops(path)).toContainEqual([100, 46])
    expect(stops(path)).toContainEqual([114, 60])
    expect(inside(path)).toBe(true)
  })
  it('分頁離角不夠遠時兩個圓角一起縮小，線不會走回頭', () => {
    for (const x of [0, 5, 18, 39, 60, 180, 195, 200]) {
      const path = folderPath({ box, round: 26, flap: { x, w: 100, y: 14 } })
      expect(inside(path), String(x)).toBe(true)
      const top = stops(path).filter(([, y]) => y === 60).map(([px]) => px)
      expect(top, String(x)).toEqual([...top].sort((a, b) => a - b))
    }
  })
  it('右上角有頭像時，面板繞著它走，右邊切齊', () => {
    const path = folderPath({ box, round: 26, flap: { x: 0, w: 100, y: 14 }, knob: { x: 258, y: 40, r: 42 } })
    expect(stops(path)).toContainEqual([300, 40])
    expect(Math.max(...stops(path).map(([x]) => x))).toBe(300)
    expect(path).toMatch(/A 42 42 0 1 1|A 42 42 0 0 1/)
  })
  it('分頁靠近頭像時，中間的圓角不會重疊', () => {
    const path = folderPath({ box, round: 26, flap: { x: 96, w: 104, y: 14 }, knob: { x: 258, y: 40, r: 42 } })
    const top = stops(path).filter(([, y]) => y === 60).map(([x]) => x)
    expect(top).toEqual([...top].sort((a, b) => a - b))
  })
  it('換分頁時從舊的滑到新的', () => {
    expect(between({ x: 0, w: 100, y: 14 }, { x: 110, w: 60, y: 14 }, 0.5)).toEqual({ x: 55, w: 80, y: 14 })
  })
})
