import { describe, expect, it } from 'vitest'
import { boardText, factsOf, moveText, nameOf, picksFor, readPick, threatened } from '../logic/ask'
import { BOARD_IDS, replay, RULES } from '../logic/boards'

describe('由 API 走棋', () => {
  it('列出來的都是合規則的走法', () => {
    for (const game of BOARD_IDS) {
      const moves = game === 'gomoku' ? [{ to: 112 }] : []
      const { cells, turn } = replay(game, moves)
      const picks = picksFor({ game, moves })
      expect(picks.length).toBeGreaterThan(10)
      for (const p of picks) expect(RULES[game].moves(cells, turn)).toContainEqual(p)
      expect(picks.length, game).toBe(new Set(picks.map((p) => moveText(game, cells, p))).size)
    }
  })
  it('棋盤和位置的名字對得上', () => {
    expect([nameOf('gomoku', 112), nameOf('xiangqi', 0), nameOf('xiangqi', 89), nameOf('checkers', 0), nameOf('checkers', 120)]).toEqual(['H8', 'A1', 'I10', '1-1', '17-1'])
    const rows = boardText('gomoku', replay('gomoku', [{ to: 112 }]).cells).split('\n')
    expect(rows).toHaveLength(16)
    expect(rows[8].slice(3).split(' ')[7]).toBe('●')
    expect(rows[0].slice(3).split(' ')[7]).toBe('H')
    expect(boardText('checkers', RULES.checkers.setup()).split('\n')).toHaveLength(17)
  })
  it('看懂模型選的編號和順便說的話', () => {
    const picks = [{ to: 1 }, { to: 2 }, { to: 3 }]
    expect(readPick('<move>2</move>\n看我的', picks)).toEqual({ move: { to: 2 }, text: '看我的' })
    expect(readPick('<move>编号3</move>', picks)).toEqual({ move: { to: 3 }, text: '' })
    expect(readPick('1', picks)).toEqual({ move: { to: 1 }, text: '' })
    expect(readPick('<move>9</move>', picks).move).toBeUndefined()
    expect(readPick('我想想', picks).move).toBeUndefined()
  })
  it('說得出哪幾顆正被對方盯上', () => {
    // 中炮隔著兵吃得到中卒，另一門炮隔著黑炮吃得到馬。
    const { cells, turn } = replay('xiangqi', [{ from: 64, to: 67 }])
    expect(turn).toBe(-1)
    expect(threatened('xiangqi', cells, turn)).toHaveLength(2)
    expect(threatened('gomoku', RULES.gomoku.setup(), 1)).toEqual([])
  })
  it('算事實時不會動到棋盤', () => {
    for (const game of BOARD_IDS) {
      const { cells, turn } = replay(game, [])
      const before = [...cells]
      for (const m of picksFor({ game, moves: [] })) factsOf(game, cells, m, turn)
      expect(cells).toEqual(before)
    }
  })
})
