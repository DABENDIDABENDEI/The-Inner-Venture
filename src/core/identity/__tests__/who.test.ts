import { describe, expect, it } from 'vitest'
import { pickCompanion, pickMe, type Me } from '..'

const cards = ['a', 'b', 'c'].map((id) => ({ id, name: id, seed: 0 }))
const me = (id: string): Me => ({ id, name: id, nickname: '', bio: '', seed: 0 })
const mine = { items: [me('u1'), me('u2'), me('u3')], activeId: 'u1' }

describe('和誰一起', () => {
  it('選過的優先，沒選過用最近聊天的，都沒有就第一張卡', () => {
    const chats = [{}, { characterId: 'gone' }, { characterId: 'b' }, { characterId: 'c' }]
    expect(pickCompanion(cards, 'c', chats)?.id).toBe('c')
    expect(pickCompanion(cards, '', chats)?.id).toBe('b')
    expect(pickCompanion(cards, 'gone', chats)?.id).toBe('b')
    expect(pickCompanion(cards, '', [])?.id).toBe('a')
    expect(pickCompanion([], 'a', chats)).toBeUndefined()
  })
})

describe('我是誰', () => {
  const chats = [{ characterId: 'a' }, { characterId: 'a', personaId: 'u2' }, { characterId: 'a', personaId: 'u3' }]
  it('對話自己記的 → 他上次認識的 → 現在的我', () => {
    expect(pickMe(mine, { characterId: 'a', personaId: 'u3' }, chats)?.id).toBe('u3')
    expect(pickMe(mine, { characterId: 'a' }, chats)?.id).toBe('u2')
    expect(pickMe(mine, { characterId: 'b' }, chats)?.id).toBe('u1')
    expect(pickMe(mine, {}, chats)?.id).toBe('u1')
  })
  it('身分刪掉了就往下找', () => {
    expect(pickMe(mine, { characterId: 'a', personaId: 'gone' }, chats)?.id).toBe('u2')
    expect(pickMe({ items: [me('u9')], activeId: 'gone' }, { characterId: 'a' }, chats)?.id).toBe('u9')
  })
})
