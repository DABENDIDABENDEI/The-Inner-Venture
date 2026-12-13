import { describe, it, expect } from 'vitest'
import { groupByDay } from '../logic/groupByDay'

const make = (id: string, at: string) => ({ id, name: id, preview: '', at, unread: 0, avatarSeed: 0, blocked: false })

describe('短信依日期分組', () => {
  it('最新的在最上面，今天、昨天、週幾、日期分得出來', () => {
    const now = new Date(2026, 11, 13, 22, 0)
    const groups = groupByDay([
      make('old', new Date(2026, 10, 20, 9).toISOString()),
      make('y', new Date(2026, 11, 12, 8).toISOString()),
      make('t2', new Date(2026, 11, 13, 7).toISOString()),
      make('t1', new Date(2026, 11, 13, 21).toISOString()),
      make('w', new Date(2026, 11, 10, 9).toISOString()),
    ], now)
    expect(groups.map((g) => g.kind)).toEqual(['today', 'yesterday', 'weekday', 'date'])
    expect(groups[0].threads.map((t) => t.id)).toEqual(['t1', 't2'])
  })
})
