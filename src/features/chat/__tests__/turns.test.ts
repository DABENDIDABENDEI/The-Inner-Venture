// 群聊的回覆拆成誰說了什麼：名字的各種寫法、替你說的不要、被禁言的不算、標記算在說話的那位身上。
import { describe, expect, it } from 'vitest'
import { calledBy, findMember, mentionAt, mentionHits, reseat, shouldReply } from '../logic/group'
import { readTurns } from '../logic/turns'
import type { ChatContact, ChatMessage, Member } from '../types'

const lin: Member = { id: 'c2', name: '小林', seed: 3 }
const he: Member = { id: 'c1', name: '陆沉', nick: '老陆', seed: 1 }
const cat: Member = { id: 'c3', name: '暹罗', seed: 4, muted: true }
const all = [he, lin, cat]
const TAGS = ['poke', 'post', 'options']
const read = (raw: string, open = false) => readTurns(raw, all, TAGS, '阿渡', open)
const lines = (raw: string, open = false) => read(raw, open).lines.map((l) => [l.who, l.text])

describe('拆成誰說了什麼', () => {
  it('全形半形冒號、括號、粗體都認得；群暱稱和本名都算他', () => {
    expect(lines('小林：早\n老陆: 早\n**陆沉**：你又迟到\n【小林】：没有\n「老陆」：有')).toEqual([['c2', '早'], ['c1', '早'], ['c1', '你又迟到'], ['c2', '没有'], ['c1', '有']])
  })
  it('換行接著說的算同一個人；不是名字的冒號不動', () => {
    expect(lines('小林：你们看\n答案：42\n真的\n老陆：行')).toEqual([['c2', '你们看'], ['c2', '答案：42'], ['c2', '真的'], ['c1', '行']])
  })
  it('名字自己一行，話在下一行', () => {
    expect(lines('小林：\n早啊')).toEqual([['c2', '早啊']])
  })
  it('替你說的、被禁言的都不要，後面接的也不要', () => {
    expect(lines('阿渡：我请客\n我最大方\n小林：真的吗\n暹罗：喵\n喵喵\n老陆：好')).toEqual([['c2', '真的吗'], ['c1', '好']])
  })
  it('整段沒寫名字，算第一位能說話的；開頭沒寫，算接著說的那位', () => {
    expect(lines('在')).toEqual([['c1', '在']])
    expect(lines('嗯\n小林：好')).toEqual([['c2', '嗯'], ['c2', '好']])
  })
  it('標記算在說話的那位身上，記得是第幾句之後，不會露出來', () => {
    const { lines: out, found } = read('小林：看这个 <post>今天的云</post>\n老陆：<poke>小林 的头</poke>\n无聊\n<options>\n好\n不要\n</options>')
    expect(out.map((l) => [l.who, l.text])).toEqual([['c2', '看这个'], ['c1', '无聊']])
    expect(found).toEqual([{ tag: 'post', text: '今天的云', who: 'c2', at: 1 }, { tag: 'poke', text: '小林 的头', who: 'c1', at: 1 }, { tag: 'options', text: '好\n不要', who: 'c1', at: 2 }])
  })
  it('還在寫的時候，只有半個名字的那行先不顯示', () => {
    expect(lines('小林：早\n老', true)).toEqual([['c2', '早']])
    expect(lines('小林：早\n老', false)).toEqual([['c2', '早'], ['c2', '老']])
    expect(lines('小林：早\n<po', true)).toEqual([['c2', '早']])
  })
  it('思考過程丟掉', () => {
    expect(lines('<think>小林：要说什么</think>小林：早')).toEqual([['c2', '早']])
  })
})

const said = (from: 'me' | 'them', text: string, event?: ChatMessage['event']): ChatMessage => ({ id: text, from, text, at: 0, ...(event ? { event } : {}) })
describe('成員', () => {
  it('用名字或群暱稱找人', () => {
    expect(findMember(all, ' 小林 ')?.id).toBe('c2')
    expect(findMember(all, '（老陆）')?.id).toBe('c1')
    expect(findMember(all, '')).toBeUndefined()
  })
  it('@ 到誰、@所有人', () => {
    expect(calledBy('@小林 在吗', all).map((m) => m.id)).toEqual(['c2'])
    expect(calledBy('@所有人 开会', all)).toHaveLength(3)
    expect(calledBy('小林在吗', all)).toEqual([])
  })
  it('打 @ 的時候列出符合的人', () => {
    expect(mentionAt('在吗 @小')).toBe('小')
    expect(mentionAt('@小林 在吗')).toBeUndefined()
    expect(mentionHits(all, '陆').map((m) => m.id)).toEqual(['c1'])
    expect(mentionHits(all, '')).toHaveLength(3)
  })
  it('設成被 @ 才說：沒叫到人就不回，拍一拍也算叫', () => {
    const group = { members: all, talk: 'called' as const }
    expect(shouldReply({}, [])).toBe(true)
    expect(shouldReply({ members: all }, [said('me', '嗨')])).toBe(true)
    expect(shouldReply(group, [said('me', '嗨')])).toBe(false)
    expect(shouldReply(group, [said('me', '@小林 嗨'), said('me', '在吗')])).toBe(true)
    expect(shouldReply(group, [said('me', '@小林 嗨'), said('them', '在'), said('me', '好')])).toBe(false)
    expect(shouldReply(group, [said('me', '@暹罗 嗨')])).toBe(false)
    expect(shouldReply(group, [said('me', '', { kind: 'poke', by: 'me', to: 'c1' })])).toBe(true)
    expect(shouldReply({ members: [cat] }, [said('me', '嗨')])).toBe(false)
  })
  it('換成員：離開的人留著名字，回來時暱稱照舊', () => {
    const c = { members: [he, lin] } as ChatContact
    expect(reseat(c, [he, lin])).toBeUndefined()
    expect(reseat(c, [lin])).toEqual({ joined: [], gone: [he] })
    expect(c.left).toEqual([he])
    reseat(c, [lin, { id: 'c1', name: '陆沉', seed: 1 }])
    expect(c.members?.at(-1)?.nick).toBe('老陆')
    expect(c.left).toEqual([])
  })
})
