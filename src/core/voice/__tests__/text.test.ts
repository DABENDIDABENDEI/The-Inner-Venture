import { describe, expect, it } from 'vitest'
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
