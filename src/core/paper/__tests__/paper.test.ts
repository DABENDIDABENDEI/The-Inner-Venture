// 紙上的字：劃掉、重點、旁邊的註記；筆跡和墨水。
import { describe, expect, it } from 'vitest'
import { hasPen, inkOn, penOf, plainText, readPen, readSheet, setPen, splitPage } from '..'

describe('拆開一頁', () => {
  it('劃掉和重點分開；沒成對的當一般的字；空行略過', () => {
    const { paragraphs } = splitPage('想说~~算了~~ ==记得==。\n\n~~没关')
    expect(paragraphs.map((p) => p.pieces)).toEqual([
      [{ kind: 'text', text: '想说' }, { kind: 'strike', text: '算了' }, { kind: 'text', text: ' ' }, { kind: 'mark', text: '记得' }, { kind: 'text', text: '。' }],
      [{ kind: 'text', text: '~~没关' }],
    ])
  })
  it('註記跟在那一段下面，同一段可以有兩條；找不到原文的放最後', () => {
    const note = (id: string, quote?: string) => ({ id, quote, text: id, by: 'x' })
    const { paragraphs, rest } = splitPage('今天开了四个会。\n很累。', [note('a', '四个会'), note('b', '今天'), note('c', '没有'), note('d')])
    expect(paragraphs[0].pieces.filter((p) => p.kind === 'quote')).toEqual([{ kind: 'quote', text: '今天', note: 'b' }, { kind: 'quote', text: '四个会', note: 'a' }])
    expect(paragraphs.map((p) => p.notes.map((n) => n.id))).toEqual([['a', 'b'], []])
    expect(rest.map((n) => n.id)).toEqual(['c', 'd'])
  })
  it('念出來時不念劃掉的', () => expect(plainText('好。~~不好~~==真的==')).toBe('好。真的'))
})

describe('筆跡', () => {
  it('沒選過的每個人固定一種；選過就記得', () => {
    expect(penOf('zz')).toEqual(penOf('zz'))
    expect(hasPen('zz')).toBe(false)
    setPen('zz', readPen({ hand: 'Loose', ink: 'nope' }))
    expect(hasPen('zz')).toBe(true)
    expect(penOf('zz').hand).toBe('loose')
  })
  it('深色的紙換成看得清楚的墨水，淺色的紙不用白色', () => {
    expect(inkOn('night', 'blue')).toBe('white')
    expect(inkOn('night', 'gold')).toBe('gold')
    expect(inkOn('plain', 'white')).toBe('black')
    expect(inkOn('kraft', 'brown')).toBe('brown')
  })
  it('認不得的紙沿用原本的', () => expect(readSheet({ paper: 'grid', tape: '?' }, { paper: 'plain', tape: 'mint' })).toEqual({ paper: 'grid', tape: 'mint' }))
})
