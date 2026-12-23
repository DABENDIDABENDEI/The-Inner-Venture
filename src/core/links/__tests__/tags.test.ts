import { describe, expect, it } from 'vitest'
import { parseReply } from '../index'

describe('回覆標籤', () => {
  it('拿出標籤內容，氣泡只留文字', () => {
    const out = parseReply('好呀。\n<post>今天的云</post>\n晚安。<status>加班中</status>', ['post', 'status'])
    expect(out.text).toBe('好呀。\n\n晚安。')
    expect(out.found).toEqual([{ tag: 'post', text: '今天的云' }, { tag: 'status', text: '加班中' }])
  })
  it('思考過程、沒寫完的標籤都不露出來', () => {
    expect(parseReply('<think>想一下</think>嗨', ['post']).text).toBe('嗨')
    expect(parseReply('<think>還在想', []).text).toBe('')
    expect(parseReply('嗨 <post>寫到一', ['post'])).toEqual({ text: '嗨', found: [] })
    expect(parseReply('嗨 <po', ['post']).text).toBe('嗨')
  })
  it('一般的小於符號和沒登記的標籤不動', () => {
    expect(parseReply('3 < 5，<b>對</b>吧', ['post']).text).toBe('3 < 5，<b>對</b>吧')
  })
})
