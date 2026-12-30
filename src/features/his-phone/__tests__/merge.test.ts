import { describe, expect, it } from 'vitest'
import { putChat, putLock, putMemo, putShot, putVisit, sortMemos, type StoredMemo } from '../logic/merge'
import type { ChatLine, PhoneRow } from '../types'

const row = (): PhoneRow => ({ id: 'x', shots: [], visits: [], chats: [] })
const me = (text: string): ChatLine => ({ from: 'him', text })
const them = (text: string): ChatLine => ({ from: 'them', text })

describe('備忘錄', () => {
  it('一樣的不再寫；同標題的改成新的內容；別人的不動', () => {
    const rows: StoredMemo[] = []
    expect(putMemo(rows, 'a', { title: '下班买', body: '牛奶、猫粮', at: 1 })).toBe(true)
    expect(putMemo(rows, 'a', { title: '下班买', body: '牛奶，猫粮。', at: 2 })).toBe(false)
    expect(putMemo(rows, 'a', { title: '要买的', body: '牛奶 猫粮', at: 2 })).toBe(false)
    expect(putMemo(rows, 'a', { title: '下班买', body: '', at: 2 })).toBe(false)
    expect(putMemo(rows, 'a', { title: '下班买', body: '牛奶、猫粮、伞', at: 3 })).toBe(true)
    expect(putMemo(rows, 'b', { title: '下班买', body: '牛奶、猫粮', at: 4 })).toBe(true)
    expect(rows.map((m) => [m.characterId, m.body, m.at])).toEqual([['a', '牛奶、猫粮、伞', 3], ['b', '牛奶、猫粮', 4]])
  })
  it('置頂的排前面，太多時拿掉最舊的，置頂的留著', () => {
    const rows: StoredMemo[] = []
    putMemo(rows, 'b', { title: '别人的', body: '', at: 0 })
    putMemo(rows, 'a', { title: '置顶', body: '', at: 0, pinned: true })
    for (let i = 1; i <= 45; i++) putMemo(rows, 'a', { title: `第${i}则`, body: `内容${i}`, at: i })
    const mine = sortMemos(rows.filter((m) => m.characterId === 'a'))
    expect(mine).toHaveLength(41)
    expect(mine.slice(0, 2).map((m) => m.title)).toEqual(['置顶', '第45则'])
    expect(mine.at(-1)!.title).toBe('第6则')
    expect(rows.some((m) => m.characterId === 'b')).toBe(true)
  })
})

describe('照片、瀏覽記錄和聊天', () => {
  it('一樣的照片和搜尋只留一份，新的在前面', () => {
    const p = row()
    expect(putShot(p, { what: '窗边的猫', at: 1 })).toBe(true)
    expect(putShot(p, { what: '窗边的猫！', note: '又是它', at: 2 })).toBe(false)
    expect(putVisit(p, { kind: 'search', text: '怎么煮热可可', at: 1 })).toBe(true)
    expect(putVisit(p, { kind: 'search', text: '伞修理', at: 2 })).toBe(true)
    expect(putVisit(p, { kind: 'page', text: '怎么煮热可可？', at: 3 })).toBe(false)
    expect(p.visits.map((v) => v.text)).toEqual(['伞修理', '怎么煮热可可'])
  })
  it('同一個人接著聊；上次最後幾句又抄一遍的拿掉', () => {
    const p = row()
    putChat(p, { name: '妈妈', at: 1, lines: [them('吃了吗'), me('嗯')] })
    putChat(p, { name: '小林', at: 2, lines: [them('打球吗')] })
    expect(putChat(p, { name: '妈妈', at: 3, lines: [them('吃了吗'), me('嗯'), them('早点睡')] })).toBe(true)
    expect(p.chats.map((c) => c.name)).toEqual(['妈妈', '小林'])
    expect(p.chats[0].lines.map((l) => l.text)).toEqual(['吃了吗', '嗯', '早点睡'])
    expect(putChat(p, { name: '妈妈', at: 4, lines: [them('吃了吗')] })).toBe(false)
    // 「嗯」本來就會說很多次，跟著新的話就留著。
    expect(putChat(p, { name: '妈妈', at: 5, lines: [me('嗯'), them('周末回来吗')] })).toBe(true)
    expect(p.chats[0]).toMatchObject({ at: 5, lines: { length: 5 } })
  })
  it('密碼一樣就不算改', () => {
    const p = row()
    expect(putLock(p)).toBe(false)
    expect(putLock(p, { code: '0412', hint: '那天' })).toBe(true)
    expect(putLock(p, { code: '0412', hint: '那天' })).toBe(false)
    expect(putLock(p, { code: '0412', hint: '海边' })).toBe(true)
    expect(putLock(p)).toBe(true)
    expect(p.lock).toBeUndefined()
  })
})
