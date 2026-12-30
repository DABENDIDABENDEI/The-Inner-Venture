import { describe, expect, it } from 'vitest'
import { assemblePrompt, badKey, splitKeys, type EntryRule } from '../index'
import { matchKeys } from '../keys'

describe('關鍵字怎麼拆', () => {
  it('逗號、頓號、中文旁邊的空格都能分開，英文詞組保留', () => {
    expect(splitKeys('钢琴, 比赛，演出、第七街')).toEqual(['钢琴', '比赛', '演出', '第七街'])
    expect(splitKeys('星星 月亮  sun')).toEqual(['星星', '月亮', 'sun'])
    expect(splitKeys('New York、St. Mary')).toEqual(['New York', 'St. Mary'])
    expect(splitKeys(' ， ')).toEqual([])
  })
  it('正則整段保留，裡面可以有逗號、空格和斜線', () => {
    expect(splitKeys('/第[0-9]{1,3}章/, 雨')).toEqual(['/第[0-9]{1,3}章/', '雨'])
    expect(splitKeys(String.raw`/a\/b, c/i、/[/,]x/`)).toEqual([String.raw`/a\/b, c/i`, '/[/,]x/'])
    expect(splitKeys('/夜 雨/')).toEqual(['/夜 雨/'])
    expect(splitKeys('1/2, 3/4')).toEqual(['1/2', '3/4'])
  })
  it('拆開再接回去還是一樣', () => {
    const keys = ['/第[0-9]{1,3}章/i', 'New York', '钢琴']
    expect(splitKeys(keys.join('、'))).toEqual(keys)
  })
  it('找得出寫錯的正則', () => {
    expect(badKey(['雨', '/(/', '/a/'])).toBe('/(/')
    expect(badKey(['/a/z'])).toBe('/a/z')
    expect(badKey(['雨', '/雨+/i', '1/2'])).toBeUndefined()
  })
})
describe('比對', () => {
  const hit = (keys: string[], texts: string[], secondary: string[] = [], logic: 'any' | 'all' | 'none' | 'notAll' = 'any') => matchKeys({ keys, secondary, logic }, texts)
  it('正則和一般關鍵字；同一個正則連續比對結果不變；寫錯的當成一般文字', () => {
    expect(hit(['/第[0-9]+章/'], ['看到第12章了'])).toEqual({ key: '/第[0-9]+章/', ok: true })
    for (let i = 0; i < 3; i++) expect(hit(['/ABC/gi'], ['abc']).ok).toBe(true)
    expect(hit(['/ABC/'], ['abc']).ok).toBe(false)
    expect(hit(['/(/'], ['寫了 /(/ 這個']).ok).toBe(true)
  })
  it('次要關鍵字的四種條件，看全部的訊息', () => {
    const texts = ['鋼琴', '比賽']
    expect(hit(['鋼琴'], texts, ['比賽', '演出']).ok).toBe(true)
    expect(hit(['鋼琴'], texts, ['演出']).ok).toBe(false)
    expect(hit(['鋼琴'], texts, ['比賽', '演出'], 'all').ok).toBe(false)
    expect(hit(['鋼琴'], texts, ['比賽'], 'all').ok).toBe(true)
    expect(hit(['鋼琴'], texts, ['比賽'], 'none').ok).toBe(false)
    expect(hit(['鋼琴'], texts, ['演出'], 'none').ok).toBe(true)
    expect(hit(['鋼琴'], texts, ['比賽', '演出'], 'notAll').ok).toBe(true)
    expect(hit(['鋼琴'], texts, ['比賽'], 'notAll').ok).toBe(false)
    expect(hit(['吉他'], texts, ['比賽'])).toEqual({ ok: false })
  })
  it('預覽說得出是次要關鍵字沒過；別的條目帶到時會再看一次', () => {
    const rule = (id: string, patch: Partial<EntryRule>): EntryRule => ({ id, title: id, content: id, keys: [], always: false, on: true, ...patch })
    const run = (entries: EntryRule[]) => assemblePrompt({
      chatId: 'c', entries, variables: { char: 'A', user: 'B' }, blocks: [{ title: 'book', on: true, role: 'system', text: '{{worldbook}}' }],
      history: [{ id: '1', role: 'user', content: '在練鋼琴' }],
    }).decisions
    const piano = rule('piano', { keys: ['鋼琴'], secondary: ['比賽'], recursive: true })
    expect(run([piano])[0]).toMatchObject({ active: false, reason: 'secondary', key: '鋼琴' })
    expect(run([piano, rule('event', { always: true, content: '下週有比賽' })])[0]).toMatchObject({ active: true, reason: 'recursive', source: 'event' })
  })
})
