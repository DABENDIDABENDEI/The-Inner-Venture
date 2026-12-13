import { describe, expect, it } from 'vitest'
import { assemble, estimateTokens, move } from '../logic/blocks'

describe('提示詞區塊', () => {
  it('上下移動，到邊界就不動', () => {
    expect(move(['a', 'b', 'c'], 1, -1)).toEqual(['b', 'a', 'c'])
    expect(move(['a', 'b'], 0, -1)).toEqual(['a', 'b'])
  })
  it('只組開著的區塊', () => {
    const out = assemble([
      { id: '1', title: '', role: 'system', text: '你好', on: true },
      { id: '2', title: '', role: 'system', text: '不要', on: false },
    ])
    expect(out).toBe('[system] 你好')
  })
  it('估 token', () => {
    expect(estimateTokens('你好abcd')).toBe(3)
  })
})
