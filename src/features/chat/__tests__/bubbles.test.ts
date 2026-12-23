import { describe, expect, it } from 'vitest'
import { dayLabel, groupByDay, lastTurn, splitBubbles } from '../logic/bubbles'
import type { ChatMessage } from '../types'

const msg = (id: string, from: 'me' | 'them', turn?: string, at = 0): ChatMessage => ({ id, from, text: id, at, turn })

describe('氣泡', () => {
  it('一行一個，拿掉開頭的名字', () => {
    expect(splitBubbles('小雨：在。\n\n 吃了吗 \n', ['小雨'])).toEqual(['在。', '吃了吗'])
  })
  it('太多行時併成最後一個', () => {
    const out = splitBubbles(Array.from({ length: 20 }, (_, i) => `${i}`).join('\n'))
    expect(out).toHaveLength(12)
    expect(out[11].split('\n')).toHaveLength(9)
  })
  it('最後一次回覆只算同一批', () => {
    expect(lastTurn([msg('a', 'them', '1'), msg('b', 'them', '2'), msg('c', 'them', '2')]).map((m) => m.id)).toEqual(['b', 'c'])
    expect(lastTurn([msg('a', 'them')]).map((m) => m.id)).toEqual(['a'])
    expect(lastTurn([msg('a', 'them'), msg('b', 'me')])).toEqual([])
  })
})

describe('日期', () => {
  const words = { today: 'T', yesterday: 'Y' }
  const now = new Date(2026, 0, 2, 0, 5).getTime()
  it('照日曆日算，不是照 24 小時', () => {
    expect(dayLabel(new Date(2026, 0, 2, 0, 1).getTime(), words, now)).toBe('T')
    expect(dayLabel(new Date(2026, 0, 1, 23, 59).getTime(), words, now)).toBe('Y')
    expect(dayLabel(new Date(2025, 11, 31, 12).getTime(), words, now)).not.toMatch(/^[TY]$/)
  })
  it('依日期分段', () => {
    const rows = [msg('a', 'me', undefined, now - 600_000), msg('b', 'me', undefined, now), msg('c', 'me', undefined, now)]
    expect(groupByDay(rows).map((g) => g.items.length)).toEqual([1, 2])
  })
})
