import { describe, expect, it } from 'vitest'
import { currentIdeas, readIdeas } from '../logic/ideas'
import type { ChatMessage } from '../types'

describe('回覆建議', () => {
  it('拿掉編號、引號、自己的名字和標記，重複的只留一個', () => {
    expect(readIdeas('1. 好呀\n2、「那你呢？」\n- 小猫：抱一下\n<options>\n\n好呀\n*凑过去* 「真的？」你又骗我', '小猫')).toEqual(['好呀', '那你呢？', '抱一下', '*凑过去* 「真的？」你又骗我'])
    expect(readIdeas('「好」「不好」')).toEqual(['「好」「不好」'])
    expect(readIdeas('3点见\n10:30见\n* 走吧')).toEqual(['3点见', '10:30见', '走吧'])
    expect(readIdeas('a\nb\nc\nd\ne\nf\ng')).toHaveLength(6)
  })
  it('之後又有人說話就過期', () => {
    const msg = (id: string): ChatMessage => ({ id, from: 'them', text: id, at: 1 })
    const contact = { ideas: { for: 'b', list: ['好'] } }
    expect(currentIdeas(contact, [msg('a'), msg('b')])).toEqual(['好'])
    expect(currentIdeas(contact, [msg('b'), msg('c')])).toEqual([])
    expect(currentIdeas({}, [])).toEqual([])
  })
})
