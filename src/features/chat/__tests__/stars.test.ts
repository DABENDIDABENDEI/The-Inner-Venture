// 收藏：你和角色分開記、角色照抄開頭就找得到、收藏過的不重複；聊天記錄的查找和匯出。
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { ChatMessage } from '../types'

const m = (id: string, from: 'me' | 'them', text: string, more: Partial<ChatMessage> = {}): ChatMessage => ({ id, from, text, at: new Date(2026, 4, 1, 9, 5).getTime(), ...more })
let messages: ChatMessage[] = []
const star = vi.fn(async (_: string, id: string, by: string, on: boolean) => { const x = messages.find((y) => y.id === id)!; x.stars = on ? [...x.stars ?? [], { by, at: Date.now() }] : [] })
vi.mock('@/core/feature', async (load) => ({ ...await load<object>(), loadRepo: async () => ({ getThread: async () => ({ messages }), star }) }))
vi.mock('@/core/wording', () => ({ wording: (key: string, vars: object) => `${key} ${Object.values(vars).join('|')}` }))
const { starAct, starredLines } = await import('../logic/starAct')
const { starredBy, starsOf } = await import('../logic/stars')
const { lookUp, markWords, toText } = await import('../logic/history')

const ctx = { chatId: 't', characterId: 'c1', charName: '陆沉', userName: '阿渡' }
beforeEach(() => {
  star.mockClear()
  messages = [m('a', 'me', '有你在就不怕打雷了'), m('b', 'them', '那我一直在', { stars: [{ by: 'me', at: 5 }] }), m('c', 'them', '早点睡', { stars: [{ by: 'me', at: 9 }] }), m('d', 'me', '晚安', { stars: [{ by: 'me', at: 3 }] })]
})

describe('收藏', () => {
  it('角色照抄開頭就能收藏你的話；他自己說的、找不到的、收藏過的都不算', async () => {
    expect(await starAct.run('有你在就不怕', ctx)).toBeUndefined()
    expect(star).toHaveBeenCalledWith('t', 'a', 'c1', true)
    expect(starredBy(messages[0], 'c1')).toBe(true)
    expect(starredBy(messages[0])).toBe(false)
    expect(await starAct.run('有你在就不怕打雷了。', ctx)).toBe(false)
    expect(await starAct.run('那我一直在', ctx)).toBe(false)
    expect(await starAct.run('没说过', ctx)).toBe(false)
    expect(star).toHaveBeenCalledTimes(1)
    expect(await starAct.state!(ctx)).toBe('chat.star.state 「有你在就不怕打雷了」')
  })
  it('他知道你收藏了他哪幾句，最近的在前；你收藏自己的不說', async () => {
    expect(await starredLines(ctx)).toBe('chat.star.knowText 阿渡|「早点睡」「那我一直在」')
    expect(starsOf(messages, 'me').map((x) => x.id)).toEqual(['c', 'b', 'd'])
    messages = [m('a', 'me', '嗨')]
    expect(await starredLines(ctx)).toBe('')
    expect(await starAct.state!(ctx)).toBe('')
  })
})

describe('聊天記錄', () => {
  const log = (): ChatMessage[] => [
    m('1', 'me', '周六去看展吗\n顺便喝咖啡'), m('2', 'them', '', { event: { kind: 'poke', by: 'c1', to: 'me' } }), m('3', 'them', '好，看完喝咖啡', { quote: { id: '1', who: 'me', text: '周六去看展吗' }, stars: [{ by: 'me', at: 1 }] }),
    m('4', 'me', '', { imageId: 'pic' }), m('5', 'them', '', { sticker: { name: '抱抱' }, imageId: 'own' }), m('6', 'them', '', { did: ['更新了状态'] }), m('7', 'me', '', { call: { state: 'done', seconds: 60, lines: [{ me: true, text: '喂' }, { text: '到家了吗' }] } }),
  ]
  it('新的在前；每個詞都要有，不分大小寫；收藏和圖片各自一類，表情包不算圖片', () => {
    const ids = (...args: [Parameters<typeof lookUp>[1], string?]): string[] => lookUp(log(), ...args).map((x) => x.id)
    expect(ids('all')).toEqual(['7', '5', '4', '3', '1'])
    expect(ids('all', '咖啡 看展')).toEqual(['1'])
    expect(ids('all', '到家')).toEqual(['7'])
    expect(ids('star')).toEqual(['3'])
    expect(ids('media')).toEqual(['4'])
  })
  it('標出找到的字；前面太長就從附近開始', () => {
    expect(markWords('看完喝咖啡(大杯)', '咖啡 (大')).toEqual([{ text: '看完喝', hit: false }, { text: '咖啡', hit: true }, { text: '(大', hit: true }, { text: '杯)', hit: false }])
    const [first] = markWords(`${'长'.repeat(80)}终点`, '终点')
    expect(first.text).toBe(`…${'长'.repeat(16)}`)
    expect(markWords('没有', '找不到')).toEqual([{ text: '没有', hit: false }])
  })
  it('匯出：一天一段，寫清楚誰幾點說了什麼；引用、通話內容都在，沒說話的不寫', () => {
    const text = toText(['标题'], [...log(), m('8', 'them', '早', { at: new Date(2026, 4, 2, 8, 0).getTime() })], {
      nameOf: (x) => (x.from === 'me' ? '阿渡' : '陆沉'), callerOf: (l) => (l.me ? '阿渡' : '陆沉'), eventOf: () => '陆沉拍了拍你',
    })
    expect(text).toMatch(/^标题\n\n—— 2026 · 5月1日[^\n]* ——\n\n阿渡 {2}09:05\n周六去看展吗\n顺便喝咖啡\n\n09:05 {2}陆沉拍了拍你\n\n陆沉 {2}09:05\n> 周六去看展吗\n好，看完喝咖啡\n/)
    expect(text).toContain('\n  阿渡：喂\n  陆沉：到家了吗\n')
    expect(text.match(/——\n/g)).toHaveLength(2)
    expect(text).not.toContain('更新了状态')
    expect(text.endsWith('陆沉  08:00\n早\n')).toBe(true)
  })
})
