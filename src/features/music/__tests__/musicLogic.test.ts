import { describe, expect, it } from 'vitest'
import { currentLine, lyricWindow, mmss, mss, progressOf, splitHighlight } from '../logic/text'
import { COVERS, coverOf } from '../logic/covers'

describe('splitHighlight', () => {
  it('標出每個關鍵字', () => {
    expect(splitHighlight('月亮掉进水底', '水底')).toEqual([{ text: '月亮掉进', hit: false }, { text: '水底', hit: true }])
    expect(splitHighlight('水底水底', '水底').filter((p) => p.hit)).toHaveLength(2)
  })
  it('空關鍵字原樣回傳', () => {
    expect(splitHighlight('小猫歌', '  ')).toEqual([{ text: '小猫歌', hit: false }])
  })
})

describe('時間和進度', () => {
  it('格式化秒數', () => {
    expect(mss(84)).toBe('1:24')
    expect(mss(238)).toBe('3:58')
    expect(mmss(204)).toBe('03:24')
    expect(mss(-3)).toBe('0:00')
  })
  it('進度夾在 0 到 1', () => {
    expect(progressOf(84, 238)).toBeCloseTo(0.353, 2)
    expect(progressOf(500, 238)).toBe(1)
    expect(progressOf(10, 0)).toBe(0)
  })
})

describe('歌詞', () => {
  const lines = [0, 20, 40, 60, 80].map((at) => ({ at, text: String(at) }))
  it('找到目前那一行', () => {
    expect(currentLine(lines, 0)).toBe(0)
    expect(currentLine(lines, 45)).toBe(2)
    expect(currentLine(lines, 999)).toBe(4)
  })
  it('以目前行為中心取範圍', () => {
    const w = lyricWindow(lines, 1, 2)
    expect(w.map((x) => x.dist)).toEqual([1, 0, 1, 2])
  })
})

describe('封面', () => {
  it('編號超出範圍會繞回', () => {
    expect(coverOf({ cover: COVERS.length })).toBe(`var(--cover-1, ${COVERS[0]})`)
    expect(coverOf({ cover: -1 })).toBe(`var(--cover-${COVERS.length}, ${COVERS[COVERS.length - 1]})`)
  })
})
