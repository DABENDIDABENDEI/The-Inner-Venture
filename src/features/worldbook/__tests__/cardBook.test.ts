import { describe, expect, it } from 'vitest'
import { fromCardBook, toCardBook } from '../logic/cardBook'
import type { WorldBook } from '../types'

describe('角色卡內嵌的世界書', () => {
  it('照順序數字排，位置和數值換成這裡的', () => {
    const out = fromCardBook({ scan_depth: 5, entries: [
      { keys: ['b'], content: '2', insertion_order: 20, extensions: { position: 4, depth: 3, role: 1, probability: 50 } },
      { keys: [' a ', ''], content: '1', comment: '标题', insertion_order: 10, position: 'after_char', constant: true, enabled: false },
    ] })
    expect(out.map((e) => e.content)).toEqual(['1', '2'])
    expect(out[0]).toMatchObject({ title: '标题', keys: ['a'], on: false, always: true, position: 'afterCard', scanDepth: 5 })
    expect(out[1]).toMatchObject({ title: 'b', position: 'depth', depth: 3, role: 'user', probability: 50 })
  })
  it('entries 是物件時也能讀', () => {
    expect(fromCardBook({ entries: { 0: { keys: ['x'], content: 'y' } } })).toHaveLength(1)
  })
  it('欄位寫得亂也能讀：空的條目跳過，整串的關鍵字拆開，沒有 extensions 也可以', () => {
    const entries = [null, { keys: '雨, 伞，', content: 'a', insertion_order: '5', extensions: null }, { content: 'b', position: 'nowhere' }, 3] as never
    expect(fromCardBook({ entries })).toMatchObject([{ keys: ['雨', '伞'], content: 'a' }, { keys: [], content: 'b', position: 'beforeCard' }])
  })
  it('匯出再匯入，條目不變；沒有條目就不附', () => {
    const entries = fromCardBook({ entries: [{ keys: ['a'], content: 'c', comment: 't', extensions: { position: 4, depth: 2, role: 2, sticky: 3, cooldown: 1 } }] })
    const book = { id: 'b', name: 'n', note: '', on: true, design: 'rain', binding: { kind: 'global' }, cover: { kind: 'auto' }, entries: entries.map((e) => ({ ...e, id: 'x' })) } as WorldBook
    expect(fromCardBook(toCardBook([book])!)).toEqual(entries)
    expect(toCardBook([{ ...book, entries: [] }])).toBeUndefined()
  })
  it('次要關鍵字和條件來回都一樣；對方沒開的不帶', () => {
    const e = { keys: ['/雨+/i'], secondary_keys: ['伞', ' '], content: 'x', selective: true, extensions: { selectiveLogic: 3 } }
    const [on, off] = fromCardBook({ entries: [e, { ...e, selective: false }] })
    expect(on).toMatchObject({ keys: ['/雨+/i'], secondary: ['伞'], logic: 'all' })
    expect(off.secondary).toEqual([])
    const book: WorldBook = { id: 'b', name: 'b', note: '', binding: { kind: 'global' }, design: 'rain', cover: { kind: 'auto' }, on: true, entries: [{ ...on, id: '1' }, { ...off, id: '2' }] }
    const back = toCardBook([book])!
    expect(Object.values(back.entries!)[0]).toMatchObject({ secondary_keys: ['伞'], selective: true, extensions: { selectiveLogic: 3 } })
    expect(fromCardBook(back)[0]).toEqual(on)
  })
})
