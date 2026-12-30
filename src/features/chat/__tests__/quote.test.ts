// 引用：標記換成氣泡上的引用、找出說的是哪一句、送給 AI 時兩邊的寫法。
import { describe, expect, it, vi } from 'vitest'
import type { ChatContact, ChatMessage } from '../types'

vi.mock('@/core/links', async (load) => ({ ...await load<object>(), knownTags: () => ['poke', 'quote', 'voice'] }))
const { historyLine } = await import('@/core/prompt')
const { findQuoted, gistOf, placeOf, quoteOf, settleQuotes } = await import('../logic/quote')
const { readReply } = await import('../logic/speak')

const solo = { id: 't', name: '陆沉', characterId: 'c1' } as ChatContact
const club = { id: 'g', name: '读书会', members: [{ id: 'c1', name: '陆沉', seed: 1 }, { id: 'c2', name: '小林', seed: 2 }] } as ChatContact
const ctx = { variables: { char: '陆沉', user: '阿渡' } } as unknown as Parameters<typeof readReply>[2]
const m = (id: string, from: 'me' | 'them', text: string, more: Partial<ChatMessage> = {}): ChatMessage => ({ id, from, text, at: 0, ...more })
const log = [m('a', 'me', '明天几点见？'), m('b', 'me', '我带了伞'), m('c', 'them', '好，八点', { who: 'c1' }), m('d', 'me', '', { imageId: 'x' })]
const read = (raw: string, contact = solo, open = false, mode = 'online') => readReply(raw, contact, { ...ctx, mode } as typeof ctx, open)
const said = (raw: string, contact = solo, open = false) => settleQuotes(read(raw, contact, open).lines, log).map((l) => [l.who, l.text, l.quote?.id])

describe('引用', () => {
  it('放在話的前面、自己一行、或寫在語音裡外都認得', () => {
    expect(said('<quote>明天几点</quote>八点，别迟到\n晚安')).toEqual([[undefined, '八点，别迟到', 'a'], [undefined, '晚安', undefined]])
    expect(said('<quote>明天几点见？</quote>\n八点')).toEqual([[undefined, '八点', 'a']])
    const [line] = settleQuotes(read('<quote>我带了伞</quote><voice>真乖</voice>').lines, log)
    expect(line).toMatchObject({ text: '真乖', voice: true, quote: { id: 'b', who: 'me' } })
    expect(settleQuotes(read('<voice><quote>我带了伞</quote>真乖</voice>').lines, log)[0]).toMatchObject({ text: '真乖', voice: true, quote: { id: 'b' } })
  })
  it('寫在最後面的算在前一句；還在寫的時候先不顯示', () => {
    expect(said('八点\n<quote>明天几点</quote>')).toEqual([[undefined, '八点', 'a']])
    expect(said('八点\n<quote>明天几点</quote>', solo, true)).toEqual([[undefined, '八点', undefined]])
    expect(said('好\n<quote>明天', solo, true)).toEqual([[undefined, '好', undefined]])
  })
  it('群聊：名字後面引用，做的事還是接在原本那句後面', () => {
    expect(said('陆沉：<quote>我带了伞</quote>借我\n小林：<quote>陆沉：好，八点</quote>太早了', club)).toEqual([['c1', '借我', 'b'], ['c2', '太早了', 'c']])
    expect(read('陆沉：<quote>我带了伞</quote>借我\n<poke>小林</poke>\n小林：喂', club).found).toEqual([{ tag: 'poke', text: '小林', who: 'c1', at: 1 }])
  })
  it('群聊裡引用別人剛剛說的；存好以後用內容找到那句', () => {
    const [, two] = settleQuotes(read('陆沉：周六老地方见\n小林：<quote>周六老地方</quote>又是我最早到', club).lines, log)
    expect(two.quote).toEqual({ id: '', who: 'c1', text: '周六老地方见' })
    expect(placeOf([...log, m('n1', 'them', '周六老地方见', { who: 'c1' }), m('n2', 'them', '又是我最早到', { who: 'c2' })], two.quote!)).toBe(4)
    expect(placeOf(log, { id: 'zz', text: '明天几点见？' })).toBe(-1)
  })
  it('找不到那句時話照樣留著，標記不露出來', () => {
    expect(said('<quote>没说过这句</quote>嗯')).toEqual([[undefined, '嗯', undefined]])
    expect(read('<quote>明天几点</quote>嗯', { ...solo, links: { 'chat/quote': false } }).lines).toEqual([{ text: '嗯' }])
    expect(read('<quote>明天几点</quote>他抬头。', solo, false, 'interact').lines).toEqual([{ text: '他抬头。' }])
  })
  it('標點不同、說過好幾次都找最近的那次；圖片也能引用', () => {
    expect(findQuoted([...log, m('e', 'me', '明天几点见')], '明天，几点')?.id).toBe('e')
    expect(findQuoted(log, gistOf(log[3]))?.id).toBe('d')
    expect(findQuoted(log, '！？')).toBeUndefined()
  })
  it('送給 AI：他的和他要寫的格式一樣，你的寫成一句話', () => {
    const name = (id?: string): string => (id === 'me' ? '阿渡' : '陆沉')
    expect(historyLine(m('x', 'them', '八点', { quote: quoteOf(log[0]) }), name).content).toBe('<quote>明天几点见？</quote>八点')
    expect(historyLine(m('y', 'me', '太早了', { quote: quoteOf(log[2]) }), name).content).toMatch(/陆沉.*好，八点[\s\S]*\n太早了$/)
  })
})
