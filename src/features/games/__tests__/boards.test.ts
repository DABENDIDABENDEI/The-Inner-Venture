import { describe, expect, it } from 'vitest'
import { BOARD_IDS, choose, HOME, piecesAfter, replay, RULES, type BoardId, type Cells, type Level, type Move, type Side } from '../logic/boards'

/** 固定的亂數，每次跑結果都一樣。 */
function seeded(seed: number): () => number {
  let s = seed
  return () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648 }
}
function put(id: BoardId, pieces: [number, number, number][]): Cells {
  const { layout, setup } = RULES[id]
  const cells = setup().fill(0)
  for (const [x, y, v] of pieces) cells[y * layout.w + x] = v
  return cells
}
const ends = (id: BoardId, cells: Cells, x: number, y: number, side: Side = 1): string[] => {
  const { w } = RULES[id].layout
  return RULES[id].moves(cells, side).filter((m) => m.from === y * w + x).map((m) => `${m.to % w},${Math.floor(m.to / w)}`).sort()
}

describe('五子棋', () => {
  const row = (...cells: number[]): Move[] => cells.map((to) => ({ to }))
  it('連成五個就贏，斜的也算', () => {
    expect(replay('gomoku', row(0, 20, 1, 21, 2, 22, 3, 23, 4)).end).toEqual({ winner: 1, why: 'five' })
    expect(replay('gomoku', row(0, 100, 16, 101, 32, 103, 48, 104, 64)).end).toEqual({ winner: 1, why: 'five' })
    expect(replay('gomoku', row(13, 40, 14, 41, 15, 42, 16, 43, 17)).end).toBeUndefined()
  })
  it('電腦會擋四個、會自己連成五個', () => {
    expect(choose('gomoku', row(112, 0, 113, 30, 114, 60, 115), 'normal')?.to).toSatisfy((to: number) => [111, 116].includes(to))
    expect([111, 116]).toContain(choose('gomoku', row(112, 0, 113, 30, 114, 60, 115, 90), 'normal')?.to)
  })
})

describe('象棋', () => {
  it('開局有 44 種走法', () => { expect(RULES.xiangqi.moves(RULES.xiangqi.setup(), 1)).toHaveLength(44) })
  it('拐馬腳、塞象眼、炮要隔一顆才能吃', () => {
    expect(ends('xiangqi', put('xiangqi', [[4, 9, 1], [3, 0, -1], [1, 9, 4], [1, 8, 7]]), 1, 9)).toEqual(['3,8'])
    expect(ends('xiangqi', put('xiangqi', [[4, 9, 1], [3, 0, -1], [2, 9, 3], [1, 8, 7]]), 2, 9)).toEqual(['4,7'])
    const cannon = put('xiangqi', [[4, 9, 1], [3, 0, -1], [0, 5, 6], [0, 3, -7], [0, 1, -5]])
    expect(ends('xiangqi', cannon, 0, 5)).toContain('0,1')
    expect(ends('xiangqi', cannon, 0, 5)).not.toContain('0,3')
  })
  it('兩個將不能面對面，也不能送將', () => {
    const cells = put('xiangqi', [[4, 9, 1], [4, 0, -1], [4, 5, 5]])
    expect(ends('xiangqi', cells, 4, 5).every((to) => to.startsWith('4,'))).toBe(true)
  })
  it('兵過河才能橫走', () => {
    const cells = put('xiangqi', [[4, 9, 1], [3, 0, -1], [0, 6, 7], [8, 4, 7]])
    expect(ends('xiangqi', cells, 0, 6)).toEqual(['0,5'])
    expect(ends('xiangqi', cells, 8, 4)).toEqual(['7,4', '8,3'])
  })
})

describe('鬥獸棋', () => {
  it('開局有 24 種走法', () => { expect(RULES.jungle.moves(RULES.jungle.setup(), 1)).toHaveLength(24) })
  it('獅虎跳河，河裡有鼠就不能跳', () => {
    expect(ends('jungle', put('jungle', [[1, 6, 7], [0, 0, -2]]), 1, 6)).toContain('1,2')
    expect(ends('jungle', put('jungle', [[1, 6, 7], [1, 4, -1]]), 1, 6)).not.toContain('1,2')
  })
  it('鼠吃象、象不能吃鼠，從河裡上岸不能吃', () => {
    expect(ends('jungle', put('jungle', [[0, 6, 1], [0, 5, -8]]), 0, 6)).toContain('0,5')
    expect(ends('jungle', put('jungle', [[0, 6, 8], [0, 5, -1]]), 0, 6)).not.toContain('0,5')
    expect(ends('jungle', put('jungle', [[1, 5, 1], [0, 5, -8]]), 1, 5)).not.toContain('0,5')
  })
  it('進了對方的陷阱誰都能吃，不能進自己的獸穴', () => {
    expect(ends('jungle', put('jungle', [[2, 7, 1], [2, 8, -8]]), 2, 7)).toContain('2,8')
    expect(ends('jungle', put('jungle', [[3, 7, 1], [0, 0, -8]]), 3, 7)).not.toContain('3,8')
  })
})

describe('跳棋', () => {
  it('開局有 14 種走法', () => { expect(RULES.checkers.moves(RULES.checkers.setup(), 1)).toHaveLength(14) })
  it('連跳會記得中間停過的洞', () => {
    const cells = RULES.checkers.setup().fill(0)
    // 正中間那排連著 9 個洞：隔著一顆跳一次，再隔一顆跳一次。
    const mid = 56
    for (const i of [mid, mid + 1, mid + 3]) cells[i] = i === mid ? 1 : -1
    expect(RULES.checkers.moves(cells, 1).find((m) => m.to === mid + 4)).toEqual({ from: mid, to: mid + 4, path: [mid + 2] })
  })
  it('對方留兩顆在裡面不走，還是可以贏', () => {
    const cells = RULES.checkers.setup().fill(0)
    HOME[-1].forEach((i, n) => { cells[i] = n < 2 ? -1 : 1 })
    expect(RULES.checkers.won(cells, 1, { to: 0 }, 0)).toBe('home')
    cells[HOME[-1][2]] = -1
    expect(RULES.checkers.won(cells, 1, { to: 0 }, 0)).toBeUndefined()
  })
})

describe('整局', () => {
  function play(id: BoardId, levels: [Level, Level], seed: number, max: number): ReturnType<typeof replay> & { moves: Move[] } {
    const random = seeded(seed)
    const moves: Move[] = []
    for (;;) {
      const now = replay(id, moves)
      if (now.end || moves.length >= max) return { ...now, moves }
      const move = choose(id, moves, levels[now.turn > 0 ? 0 : 1], random)
      expect(RULES[id].moves(now.cells, now.turn)).toContainEqual(move)
      moves.push(move!)
    }
  }
  for (const id of BOARD_IDS) {
    it(`${id}：電腦自己下得完，棋子和局面對得上`, () => {
      const { end, cells, moves } = play(id, ['easy', 'easy'], 7, 600)
      expect(end).toBeDefined()
      const shown = Array<number>(cells.length).fill(0)
      for (const p of piecesAfter(id, moves)) shown[p.cell] = p.kind * p.side
      expect(shown).toEqual(cells)
    }, 60_000)
  }
  it('一直重複同樣的局面是和棋', () => {
    const [a, b] = [81, 0].map((from) => [{ from, to: from + (from ? -9 : 9) }, { from: from + (from ? -9 : 9), to: from }])
    const round = [a[0], b[0], a[1], b[1]]
    expect(replay('xiangqi', round).end).toBeUndefined()
    expect(replay('xiangqi', [...round, ...round]).end).toEqual({ winner: 0, why: 'repeat' })
  })
})
