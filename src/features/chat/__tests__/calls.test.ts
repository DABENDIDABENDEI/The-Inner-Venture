import { beforeEach, describe, expect, it } from 'vitest'
import type { PromptContext } from '@/core/prompt'
import { laterCalls, planCall, takeDue, whenOf } from '../logic/call/later'
import { calledLately } from '../logic/call/incoming'
import { readReply } from '../logic/speak'
import type { ChatContact, ChatMessage } from '../types'

const NOW = new Date(2026, 4, 1, 21, 30).getTime()
const at = (text: string): string | undefined => {
  const found = whenOf(text, NOW)
  return found && `${new Date(found.at).getMonth() + 1}/${new Date(found.at).getDate()} ${new Date(found.at).getHours()}:${String(new Date(found.at).getMinutes()).padStart(2, '0')} ${found.rest}`
}
describe('whenOf', () => {
  it('reads the ways a time can be written', () => {
    expect(at('30分钟后 听你讲完')).toBe('5/1 22:00 听你讲完')
    expect(at('半小时后')).toBe('5/1 22:00 ')
    expect(at('两个小时后，叫你睡觉')).toBe('5/1 23:30 叫你睡觉')
    expect(at('明天 07:00 叫你起床')).toBe('5/2 7:00 叫你起床')
    expect(at('后天 9:05')).toBe('5/3 9:05 ')
    expect(at('22:10 说晚安')).toBe('5/1 22:10 说晚安')
    expect(at('2026-05-20 13:14 纪念日')).toBe('5/20 13:14 纪念日')
  })
  it('a clock time already past today means tomorrow', () => { expect(at('07:00')).toBe('5/2 7:00 ') })
  it('ignores what makes no sense', () => {
    for (const bad of ['', '晚点', '25:00', '2020-01-01 10:00', '2027-01-01 10:00', '0分钟后']) expect(whenOf(bad, NOW), bad).toBeUndefined()
  })
})
describe('planCall', () => {
  beforeEach(() => localStorage.clear())
  it('keeps a call once and can take it back', () => {
    expect(planCall('a', '明天 07:00 叫你起床', NOW)).toContain('叫你起床')
    expect(planCall('a', '明天 07:01 起床', NOW)).toBe(false)
    planCall('b', '30分钟后', NOW)
    expect(laterCalls('a')).toHaveLength(1)
    expect(planCall('a', '取消：22:00', NOW)).toBe(false)
    expect(planCall('a', '取消：明天 07:00', NOW)).toContain('unplanned')
    expect(laterCalls('a')).toEqual([])
    expect(laterCalls('b')).toHaveLength(1)
  })
  it('rings when due, only notes it when far too late', () => {
    planCall('a', '30分钟后 一', NOW)
    planCall('a', '2小时后 二', NOW)
    expect(takeDue(NOW)).toEqual([])
    expect(takeDue(NOW + 31 * 60_000).map((x) => [x.why, x.late])).toEqual([['一', false]])
    expect(takeDue(NOW + 300 * 60_000).map((x) => [x.why, x.late])).toEqual([['二', true]])
    expect(laterCalls()).toEqual([])
  })
})
it('does not ring again right after a missed call', () => {
  const missed = { id: '1', from: 'them', text: '', at: NOW, call: { state: 'missed' } } as ChatMessage
  expect(calledLately([missed], NOW + 60_000)).toBe(true)
  expect(calledLately([missed], NOW + 3_600_000)).toBe(false)
  expect(calledLately([{ ...missed, call: { state: 'done', seconds: 20 } }], NOW + 1000)).toBe(false)
})
describe('voice in a reply', () => {
  const contact = { id: 'a', name: '他', seed: 1 } as ChatContact
  const ctx = { variables: { char: '他', user: '你' }, mode: 'chat' } as unknown as PromptContext
  const read = (raw: string, more: Partial<ChatContact> = {}) => readReply(raw, { ...contact, ...more }, ctx).lines
  it('becomes its own bubble in the right place', () => {
    expect(read('在忙\n<voice>晚安，\n早点睡。</voice>\n明天见')).toEqual([{ text: '在忙' }, { text: '晚安， 早点睡。', voice: true }, { text: '明天见' }])
  })
  it('is plain text when turned off', () => {
    expect(read('<voice>晚安</voice>', { links: { 'chat/voice': false } })).toEqual([{ text: '晚安' }])
  })
})
