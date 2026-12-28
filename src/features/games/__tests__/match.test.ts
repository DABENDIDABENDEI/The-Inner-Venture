import { describe, expect, it, vi } from 'vitest'
import cn from '../locales/zh-CN.json'
import { i18n } from '@/core/i18n'
import { forgotten } from '../logic/background'
import type { Move } from '../logic/boards'
import { isMyTurn, outcome, tally, undoTo } from '../logic/match'
import { endText, momentOf } from '../logic/moments'
import { worthIt } from '../logic/voice'
import type { Match } from '../types'

vi.mock('@/core/prompt', () => ({ speakAs: vi.fn() }))
i18n.global.setLocaleMessage('zh-CN', { games: cn } as never)
i18n.global.locale.value = 'zh-CN'
const match = (more: Partial<Match> = {}): Match => ({ id: 'm', game: 'gomoku', characterId: 'c1', name: '他', level: 'normal', brain: 'local', mine: 1, speak: true, moves: [], talk: [], spoke: 0, spokeAt: 0, at: 0, ...more })
const stones = (...cells: number[]): Move[] => cells.map((to) => ({ to }))

describe('一局棋', () => {
  it('悔棋退回你上一次要走的時候', () => {
    expect([undoTo(2, 1), undoTo(1, 1), undoTo(0, 1)]).toEqual([0, 0, undefined])
    expect([undoTo(1, -1), undoTo(3, -1), undoTo(2, -1)]).toEqual([undefined, 1, 1])
  })
  it('輪到誰、勝負和戰績', () => {
    expect([isMyTurn(match()), isMyTurn(match({ mine: -1 })), isMyTurn(match({ end: { winner: 1, why: 'five' } }))]).toEqual([true, false, false])
    const all = [match({ end: { winner: 1, why: 'five' } }), match({ mine: -1, end: { winner: 1, why: 'five' } }), match({ end: { winner: 0, why: 'full' } }), match()]
    expect(all.slice(0, 3).map(outcome)).toEqual(['win', 'lose', 'draw'])
    expect(tally(all, () => true)).toEqual({ win: 1, lose: 1, draw: 1 })
  })
  it('放了一天、輪到你、還沒提醒過的才提醒', () => {
    const day = 86_400_000
    const m = match({ moves: stones(1, 2), at: 1 })
    expect(forgotten(m, day + 2)).toBe(true)
    expect(forgotten(m, day)).toBe(false)
    expect(forgotten({ ...m, reminded: true }, day * 2)).toBe(false)
    expect(forgotten({ ...m, moves: stones(1) }, day * 2)).toBe(false)
  })
})

describe('值得說的事', () => {
  it('連成三個要兩頭空、四個要還能連', () => {
    expect(momentOf(match({ moves: stones(112, 5, 113, 35, 114) }), '小雨')).toBe('小雨刚连成了三个子，两头都是空的')
    expect(momentOf(match({ moves: stones(112, 111, 113, 35, 114) }), '小雨')).toBe('')
    expect(momentOf(match({ moves: stones(112, 111, 113, 35, 114, 60, 115) }), '小雨')).toContain('四个子')
    // 貼著右邊界的四個，另一頭被擋住就沒得連了；不能算到下一排去。
    expect(momentOf(match({ moves: stones(11, 10, 12, 35, 13, 60, 14) }), '小雨')).toBe('')
  })
  it('將軍和吃大子，說得出是誰', () => {
    expect(momentOf(match({ game: 'xiangqi', moves: [{ from: 81, to: 31 }] }), '小雨')).toBe('小雨刚将了你的军')
    expect(momentOf(match({ game: 'xiangqi', mine: -1, moves: [{ from: 64, to: 1 }] }), '小雨')).toBe('你刚用炮吃掉了小雨的马')
  })
  it('說太多或剛說過就不說，由 API 走棋時不另外問', () => {
    const moves = stones(112, 5, 113, 35, 30, 200, 60, 220, 114)
    expect(worthIt(match({ moves, spoke: 1 }), '小雨')).toBe(true)
    expect(worthIt(match({ moves, spoke: 4 }), '小雨')).toBe(false)
    expect(worthIt(match({ moves, spoke: 1, spokeAt: 5 }), '小雨')).toBe(false)
    expect(worthIt(match({ moves, spoke: 1, brain: 'api' }), '小雨')).toBe(false)
  })
  it('結果寫得出誰贏', () => {
    expect(endText(match({ end: { winner: -1, why: 'mate' } }), '小雨')).toBe('将死，他获胜')
    expect(endText(match({ end: { winner: 0, why: 'repeat' } }), '小雨')).toBe('同一局面出现三次，和棋')
  })
})
