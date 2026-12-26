import { describe, expect, it } from 'vitest'
import { nextBond, nextNotes, noteLines, readBond } from '../logic/bond'

describe('他怎麼看你們', () => {
  it('第一行是關係，後面是想法；寫了欄位名也讀得懂', () => {
    expect(readBond('关系：会等你的人\n想法：嘴上不说。\n其实很在意。')).toEqual({ name: '会等你的人', feeling: '嘴上不说。\n其实很在意。' })
    expect(readBond('「欠你一顿饭的人」')).toEqual({ name: '欠你一顿饭的人', feeling: '' })
    expect(readBond('我也说不清楚我们现在到底算是什么关系，再等等吧')).toMatchObject({ name: '' })
  })
  it('關係換了才留下以前的說法；只寫一半時另一半不動', () => {
    const a = nextBond(undefined, '同事\n还好。', 1)!
    const b = nextBond(a, '同事\n有点想见她。', 2)!
    expect(b.past).toBeUndefined()
    const c = nextBond(b, '会绕路的同事', 3)!
    expect(c).toEqual({ name: '会绕路的同事', feeling: '有点想见她。', at: 3, past: [{ name: '同事', at: 2 }] })
    expect(nextBond(c, '  \n')).toBe(c)
  })
})

describe('小本子', () => {
  let n = 0
  const id = (): string => `n${++n}`
  it('一行一件，不重複記，能打勾也能劃掉', () => {
    const a = nextNotes([], '- 冬天去看海\n1. 学做蛋糕\n无', 'him', id, 1)
    expect(a.map((x) => x.text)).toEqual(['冬天去看海', '学做蛋糕'])
    const b = nextNotes(a, '冬天去看海。\n完成：看海\n劃掉：学做蛋糕\n完成：没写过的事', 'him', id, 2)
    expect(b).toEqual([{ ...a[0], done: true }])
    expect(a[0].done).toBeUndefined()
  })
  it('放進提示詞時，做到的只留最近三件', () => {
    const list = nextNotes([], 'a\nb\nc\nd\ne', 'me', id).map((x, i) => ({ ...x, done: i > 0 }))
    expect(noteLines(list, (x) => `${x}!`)).toEqual(['- a', '- c!', '- d!', '- e!'])
  })
})
