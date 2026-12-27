import { describe, expect, it } from 'vitest'
import { idleLines, nextMood, tidyBar, typingLine } from '../logic/statusBar'

const words = { online: '在线', days: (n: number) => `第 ${n} 天` }

describe('名字下面那一行', () => {
  it('他寫的心情：兩行、只有心情、只有心情語', () => {
    expect(nextMood(undefined, '心情：🌧️ 想你\n心情语：「雨还没停」', 1)).toEqual({ name: '🌧️ 想你', line: '雨还没停', at: 1 })
    const old = { name: '😴 困', line: '再睡五分钟', at: 1 }
    expect(nextMood(old, '🎉 开心', 2)).toEqual({ name: '🎉 开心', line: '再睡五分钟', at: 2 })
    expect(nextMood(old, '今天的风很舒服，想出去走一走', 2)).toEqual({ name: '😴 困', line: '今天的风很舒服，想出去走一走', at: 2 })
    expect(nextMood(old, ' \n ')).toBe(old)
  })
  it('只輪到有內容、有選的；都沒有時顯示在線', () => {
    const contact = { status: '加班中', mood: { name: '😴 困', line: '', at: 1 }, since: Date.now() }
    expect(idleLines(contact, tidyBar(), words)).toEqual(['加班中', '😴 困'])
    expect(idleLines(contact, tidyBar({ show: ['days', 'custom'], custom: '一\n\n二' }), words)).toEqual(['第 1 天', '一', '二'])
    expect(idleLines({ status: '' }, tidyBar(), words)).toEqual(['在线'])
    expect(idleLines({ status: '加班中' }, tidyBar({ show: [] }), words)).toEqual([])
  })
  it('回覆時從自訂的裡面抽一句，沒寫就用預設', () => {
    const bar = tidyBar({ typing: 'A\nB' })
    expect([0, 0.49, 0.5, 0.99].map((r) => typingLine(bar, r, '预设'))).toEqual(['A', 'A', 'B', 'B'])
    expect(typingLine(tidyBar(), 0.5, '预设')).toBe('预设')
  })
  it('補齊設定，不認得的丟掉', () => {
    expect(tidyBar({ show: ['line', 'x' as never, 'status'], every: 7 })).toEqual({ show: ['status', 'line'], custom: '', typing: '', every: 10 })
    expect(tidyBar({ every: 0 }).every).toBe(0)
  })
})
