import { describe, expect, it } from 'vitest'
import { emptyCard } from '../logic/card'
import { mergeDraft, parseDraft } from '../logic/draft'
import { fromBase64, readPngTexts, toBase64, writePngTexts } from '../logic/png'
import { fromSt, toSt } from '../logic/stCard'

// 1×1 的 PNG。
const PNG = Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='), (c) => c.charCodeAt(0))

describe('PNG 裡的文字', () => {
  it('寫進去再讀出來一樣，中文也可以，重寫會換掉舊的', async () => {
    const once = writePngTexts(PNG, { chara: toBase64('第一次') })
    const twice = writePngTexts(once, { chara: toBase64('小雨🌧'), ccv3: toBase64('{}') })
    const texts = await readPngTexts(twice)
    expect(Object.keys(texts)).toEqual(['chara', 'ccv3'])
    expect(fromBase64(texts.chara)).toBe('小雨🌧')
  })
  it('不是 PNG 會丟錯', async () => {
    await expect(readPngTexts(new Uint8Array([1, 2, 3]))).rejects.toThrow()
  })
})

describe('通用角色卡格式', () => {
  const card = { ...emptyCard(), name: '小雨', tagline: '话不多', tags: ['温柔'], description: 'd', greeting: 'g', greetings: ['g2'], examples: 'e', systemPrompt: 's', finalPrompt: 'f', creator: 'c', creatorNotes: 'n' }
  it('匯出再匯入，內容不變', () => {
    for (const version of [2, 3] as const) {
      const { card: back, book } = fromSt(JSON.parse(JSON.stringify(toSt(card, undefined, version))))
      expect({ ...back, seed: 0 }).toEqual(card)
      expect(book).toBeUndefined()
    }
  })
  it('V1 的平鋪格式也認得', () => {
    expect(fromSt({ name: 'Ann', first_mes: 'hi', mes_example: 'x' }).card).toMatchObject({ name: 'Ann', greeting: 'hi', examples: 'x' })
  })
  it('指定深度的提示變成一條固定生效的條目', () => {
    const { book } = fromSt({ data: { name: 'Ann', character_book: { entries: [{ keys: ['a'], content: 'b' }] }, extensions: { depth_prompt: { prompt: '记得', depth: 2, role: 'user' } } } })
    expect(book?.entries).toHaveLength(2)
    expect((book?.entries as unknown[])[1]).toMatchObject({ content: '记得', constant: true, extensions: { position: 4, depth: 2, role: 1 } })
  })
  it('沒有名字就不是角色卡', () => { expect(() => fromSt({ foo: 1 })).toThrow() })
})

describe('AI 草稿', () => {
  it('從前後多說話的回覆裡找出 JSON，只收認得的欄位', () => {
    expect(parseDraft('好的：\n```json\n{"name":"Ann","tags":["a",1],"evil":"x"}\n```')).toEqual({ name: 'Ann', tags: ['a'] })
    expect(() => parseDraft('不行')).toThrow()
  })
  it('補空白時不動已經寫好的', () => {
    const card = { ...emptyCard(), name: '小雨' }
    expect(mergeDraft(card, { name: 'Ann', tagline: 't', tags: ['a'] }, true)).toEqual({ tagline: 't', tags: ['a'] })
    expect(mergeDraft(card, { name: 'Ann' }, false)).toEqual({ name: 'Ann' })
  })
})
