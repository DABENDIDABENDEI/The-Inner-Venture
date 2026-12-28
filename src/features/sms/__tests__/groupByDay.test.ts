import { describe, it, expect } from 'vitest'
import { groupByDay } from '../logic/groupByDay'

const make = (id: string, date: Date) => ({ id, name: id, seed: 0, last: '', at: date.getTime(), unread: 0, held: 0, every: 0, alone: 0 })

describe('短信依日期分組', () => {
  it('最新的在最上面，今天、昨天、週幾、日期分得出來', () => {
    const now = new Date(2026, 11, 13, 22, 0)
    const groups = groupByDay([
      make('old', new Date(2026, 10, 20, 9)),
      make('y', new Date(2026, 11, 12, 8)),
      make('t2', new Date(2026, 11, 13, 7)),
      make('t1', new Date(2026, 11, 13, 21)),
      make('w', new Date(2026, 11, 10, 9)),
    ], now)
    expect(groups.map((g) => g.kind)).toEqual(['today', 'yesterday', 'weekday', 'date'])
    expect(groups[0].threads.map((t) => t.id)).toEqual(['t1', 't2'])
  })
})
