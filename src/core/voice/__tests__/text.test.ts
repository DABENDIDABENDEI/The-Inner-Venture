import { describe, expect, it } from 'vitest'
import { rank, tongueOf } from '../engines/system'
import { secondsOf, sentences, spoken } from '../text'

describe('spoken', () => {
  it('keeps only what can be said', () => {
    expect(spoken('（小声）我想你了😳 *抱住你*')).toBe('我想你了')
    expect(spoken('「好」**真的**')).toBe('好真的')
    expect(spoken('👨‍👩‍👧❤️')).toBe('')
  })
})
describe('sentences', () => {
  it('splits what is finished and leaves the rest', () => {
    expect(sentences('我刚到家。你呢，吃了')).toEqual({ done: ['我刚到家。'], rest: '你呢，吃了' })
  })
  it('joins very short ones with the next', () => {
    expect(sentences('嗯。我在听。')).toEqual({ done: ['嗯。我在听。'], rest: '' })
    expect(sentences('嗯。')).toEqual({ done: [], rest: '嗯。' })
  })
  it('keeps closing marks with their sentence', () => {
    expect(sentences('他说「我不去了。」然后走了').done).toEqual(['他说「我不去了。」'])
  })
})
it('secondsOf is never zero and follows speed', () => {
  expect(secondsOf('')).toBe(1)
  expect(secondsOf('一二三四五六七八九十一二三四五六七八九十一', 0.5)).toBe(10)
})
describe('system voices', () => {
  const voices = ['en-GB', 'zh-TW', 'zh_CN', 'yue-HK', 'en-US'].map((lang) => ({ lang, name: lang, voiceURI: lang }))
  it('puts voices of the interface language first', () => {
    expect(rank(voices, 'zh-CN').map((v) => v.id)).toEqual(['zh_CN', 'zh-TW', 'yue-HK', 'en-GB', 'en-US'])
    expect(rank(voices, 'en').map((v) => v.id).slice(0, 2)).toEqual(['en-GB', 'en-US'])
  })
  it('reads Chinese text with a Chinese voice even when the interface is English', () => {
    expect([tongueOf('你好', 'en'), tongueOf('Hello', 'en'), tongueOf('Hello', 'zh-TW')]).toEqual(['zh-CN', 'en', 'zh-TW'])
  })
})
