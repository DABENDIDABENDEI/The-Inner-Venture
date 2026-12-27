import { describe, expect, it } from 'vitest'
import { dayLabel, lastTurn, listTime, splitBubbles, withStamps } from '../logic/bubbles'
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
  it('列表上今天只寫時間，昨天加上「昨天」，更早的寫日期', () => {
    const at = (day: number, hour: number) => listTime(new Date(2026, 0, day, hour, 1).getTime(), words, now)
    expect(at(2, 0)).not.toContain('T')
    expect(at(2, 0)).toMatch(/0:01/)
    expect(at(1, 22)).toMatch(/^Y .*:01/)
    expect(at(0, 22)).not.toMatch(/^Y|:01/)
  })
  it('隔五分鐘或換一天才放時間，不是今天的帶上日期', () => {
    const at = [now - 600_000, now - 120_000, now, now + 60_000, now + 400_000]
    const stamps = withStamps(at.map((x, i) => msg(`${i}`, 'me', undefined, x)), words, 0, now).map((r) => r.stamp)
    expect(stamps[0]).toMatch(/^Y .*23:55/)
    // 00:03 離上一則超過五分鐘；00:05、00:06 接著說；00:11 又隔了一陣子。
    expect(stamps.slice(1).map((s) => !!s)).toEqual([true, false, false, true])
    expect(stamps[1]).not.toMatch(/T|Y/)
  })
  it('只要後半段時，時間照樣跟前一則比', () => {
    const rows = [now - 60_000, now, now + 60_000].map((x, i) => msg(`${i}`, 'me', undefined, x))
    expect(withStamps(rows, words, 1, now).map((r) => [r.message.id, !!r.stamp])).toEqual([['1', false], ['2', false]])
  })
})
