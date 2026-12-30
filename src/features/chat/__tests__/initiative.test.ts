// 主動來找你的分寸：有間隔、每天有上限、你一直沒回就停下來；這段對話設成關閉就都不說。
import { describe, expect, it, vi } from 'vitest'

vi.mock('../logic/engine', () => ({ live: {}, reply: vi.fn() }))
const { cuesOf, LIMIT, mayStart } = await import('../logic/initiative')
type Message = Parameters<typeof mayStart>[1][number]
const HOUR = 3_600_000
const now = new Date(2026, 11, 30, 20).getTime()
let n = 0
const said = (from: 'me' | 'them', hoursAgo: number, cue = false): Message => ({ id: `m${++n}`, from, text: 'x', at: now - hoursAgo * HOUR, ...(cue ? { cue } : {}) })

describe('什麼時候可以主動說', () => {
  it('沒設定時是偶爾；關閉就都不說', () => {
    expect(cuesOf()).toBe('some')
    expect(mayStart('off', [], true, now)).toBe(false)
  })
  it('剛聊過就等一下；你正等著的事不用等', () => {
    const just = [said('me', 0.4)]
    expect(mayStart('some', just, false, now)).toBe(false)
    expect(mayStart('often', just, false, now)).toBe(true)
    expect(mayStart('some', just, true, now)).toBe(true)
    expect(mayStart('some', [said('me', 2)], false, now)).toBe(true)
  })
  it('你一直沒回，說幾次就停；你回了又可以', () => {
    const alone = Array.from({ length: LIMIT }, (_, i) => said('them', 20 - i * 3, true))
    expect(mayStart('often', alone, true, now)).toBe(false)
    expect(mayStart('often', [...alone, said('me', 1)], false, now)).toBe(true)
  })
  it('一天有上限；同一次說的幾則只算一次', () => {
    const day = Array.from({ length: 4 }, (_, i) => [said('them', 22 - i * 5, true), said('me', 21 - i * 5)]).flat()
    expect(mayStart('some', day, false, now)).toBe(false)
    expect(mayStart('often', day, false, now)).toBe(true)
    const once = [said('them', 5, true), said('them', 5, true), said('them', 5, true)].map((m) => ({ ...m, turn: 't' }))
    expect(mayStart('some', once, false, now)).toBe(true)
  })
})
