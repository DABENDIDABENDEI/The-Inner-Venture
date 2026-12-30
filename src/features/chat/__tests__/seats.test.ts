// 群通話：誰說了哪一句、誰沒接、還在寫時不搶著念。
import { describe, expect, it } from 'vitest'
import { historyLine } from '@/core/prompt'
import { cut, joined, pitchOf, readLeave, readTalk, seatsOf } from '../logic/call/seats'
import type { Member } from '../types'

const members: Member[] = [{ id: 'a', name: '他', seed: 1 }, { id: 'b', name: '小林', nick: '林林', seed: 2 }, { id: 'c', name: '暹罗', seed: 3, muted: true }]
const talk = (raw: string, open = false) => cut(readTalk(raw, { members }, [], '小猫', open).rows, !open)

describe('群通話', () => {
  it('每句都知道是誰說的，掛斷和離開的記號不會念出來', () => {
    expect(talk('他：喂？听得到吗？\n林林：到了到了。<hangup/>')).toEqual([{ who: 'a', text: '喂？听得到吗？' }, { who: 'b', text: '到了到了。' }])
    const { rows, found } = readTalk('他：我先挂了。\n<leave>他</leave>\n小林：拜拜。', { members }, [], '小猫')
    expect(rows.map((r) => r.who)).toEqual(['a', 'b'])
    expect(found).toMatchObject([{ tag: 'leave', text: '他' }])
  })
  it('還在寫的時候，只有寫完的句子先念', () => {
    expect(talk('他：今天好冷啊，真的。我刚', true).map((s) => s.text).join('')).toBe('今天好冷啊，真的。')
    // 換人說了，前一位那句就算沒有標點也說完了。
    expect(talk('他：等一下\n林林：你', true)).toEqual([{ who: 'a', text: '等一下' }])
    // 名字只寫了一半。
    expect(talk('他：等一下\n小', true).map((s) => s.who)).not.toContain('b')
  })
  it('禁言的和你自己的話不念', () => {
    expect(talk('暹罗：喵。\n小猫：我来说。\n他：好的好的。').map((s) => s.who)).toEqual(['a'])
  })
  it('沒接的人可以傳一句話', () => {
    expect(readLeave('林林：在上课，晚点打给你', members)).toEqual({ who: 'b', text: '在上课，晚点打给你' })
    expect(readLeave(' 他 ', members)).toEqual({ who: 'a', text: '' })
    expect(readLeave('路人：不在', members)).toBeUndefined()
  })
  it('打來的那位已經在了，禁言的不算', () => {
    const seats = seatsOf({ members }, 'b')!
    expect(seats.map((s) => [s.name, s.state])).toEqual([['他', 'waiting'], ['林林', 'here']])
    seats[0].state = 'away'
    expect(joined(seats)).toEqual(['b'])
    expect(pitchOf(seats, 'a')).not.toBe(pitchOf(seats, 'b'))
    expect(seatsOf({})).toBeUndefined()
  })
  it('之後聊天時，知道電話是誰打的、誰接了、誰說了什麼', () => {
    const nameOf = (id?: string): string => ({ me: '小猫', a: '他', b: '小林' })[id ?? ''] ?? ''
    const line = historyLine({ id: '1', from: 'them', who: 'b', text: '', call: { state: 'done', seconds: 130, who: ['a', 'b'], lines: [{ who: 'b', text: '喂' }, { me: true, text: '在' }] } }, nameOf)
    expect(line.content).toBe('（小林在群里打了语音电话，小猫、他接了，讲了大约 2 分钟，电话里说的是：）\n小林：喂\n小猫：在')
    expect(line.role).toBe('user')
    const missed = historyLine({ id: '2', from: 'me', text: '', call: { state: 'declined', who: [] } }, nameOf)
    expect(missed.content).toBe('（小猫在群里打了语音电话，没有接通。）')
  })
})
