import { describe, expect, it } from 'vitest'
import { looseJson } from '@/core/ai'
import { parseCrowd, parseSquare, splitScenes } from '../logic/parse'

describe('整理 AI 寫的路人', () => {
  it('前後有別的字、包在程式碼框裡也讀得到', () => {
    expect(looseJson('好的：\n```json\n{"a":1}\n```\n希望你喜歡')).toEqual({ a: 1 })
    expect(looseJson('沒有')).toEqual({})
  })
  it('寫到一半斷掉時，前面完整的還在', () => {
    const cut = '{"comments":[{"name":"甲","text":"好看"},{"name":"乙","text":"真的'
    expect(parseCrowd(cut).lines.map((l) => l.name)).toEqual(['甲'])
    const square = '{"posts":[{"name":"甲","text":"一","comments":[]},{"name":"乙","text":"二","comments":[{"name":"丙","text":"三"}'
    expect(parseSquare(square).map((p) => p.name)).toEqual(['甲', '乙'])
  })
  it('缺名字或內容的丟掉，數字和長度有上限', () => {
    const out = parseCrowd(JSON.stringify({ comments: [{ name: '', text: 'x' }, { name: '甲' }, { name: '乙', text: '字'.repeat(500), to: '甲' }, 'x', null], likes: 1e9, lookers: ['丙', 3, ''] }))
    expect(out.lines).toHaveLength(1)
    expect(out.lines[0].text).toHaveLength(160)
    expect(out).toMatchObject({ likes: 99, lookers: ['丙'] })
    expect(parseCrowd('{"likes":"多"}')).toEqual({ lines: [], likes: 0, lookers: [] })
  })
  it('【圖】分出來當成照片', () => {
    expect(splitScenes('今天風很大\n【图】海邊的旗子\n[圖]：一杯茶')).toEqual({ text: '今天風很大', scenes: ['海邊的旗子', '一杯茶'] })
    expect(splitScenes('只有字')).toEqual({ text: '只有字', scenes: [] })
  })
})
