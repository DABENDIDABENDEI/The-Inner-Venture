import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { historyLine, type PromptContext } from '@/core/prompt'
import type { ChatContact, ChatMessage } from '../types'

vi.mock('@/core/links', async (load) => ({ ...await load<object>(), knownTags: () => ['quote', 'sticker', 'voice'], runActions: async () => [] }))
const { packs } = await import('../data/stickers')
const { findSticker, forgetPicks, stickersFor } = await import('../logic/sticker')
const { readReply, toMessages } = await import('../logic/speak')
const { nameFromFile, readList, readNames } = await import('../logic/stickerImport')

const ctx = { variables: { char: '陆沉', user: '阿渡' } } as unknown as PromptContext
const him: ChatContact = { id: 'x', name: '陆沉', seed: 1, status: '', characterId: 'c1' }
const said = async (raw: string, contact = him) => (await toMessages(readReply(raw, contact, ctx), contact, ctx, 't')).map((m) => [m.text, m.sticker?.name ?? '', m.imageId ?? ''])

beforeEach(() => {
  forgetPicks()
  packs.value = [
    { id: 'built-in', name: '', ai: true, items: [{ id: 'hug', name: '抱抱', art: 'hug' }, { id: 'night', name: '晚安', art: 'night' }] },
    { id: 'mine', name: '', ai: true, items: [{ id: 'a', name: '猫猫探头', imageId: 'pic' }, { id: 'b', name: '', imageId: 'blank' }] },
    { id: 'secret', name: '私藏', ai: false, items: [{ id: 'c', name: '翻白眼', url: 'https://x.test/a.gif' }] },
  ]
})
afterEach(() => { packs.value = [] })

describe('角色傳的表情包', () => {
  it('自成一則，順序不變；上傳的圖帶著 imageId', async () => {
    expect(await said('过来\n<sticker>抱抱</sticker>\n早点睡 <sticker>猫猫探头</sticker>')).toEqual([['过来', '', ''], ['', '抱抱', ''], ['早点睡', '', ''], ['', '猫猫探头', 'pic']])
  })
  it('名稱寫得不完全一樣也找得到；沒有的、不給角色用的直接拿掉', async () => {
    expect(findSticker('「抱抱」表情')?.id).toBe('hug')
    expect(findSticker('猫咪探头')?.id).toBe('a')
    expect(await said('好\n<sticker>翻白眼</sticker>\n<sticker>火箭升空</sticker>')).toEqual([['好', '', '']])
    expect(await said('<sticker>火箭升空</sticker>')).toEqual([['[火箭升空]', '', '']])
  })
  it('關掉這個動作就不傳', async () => {
    expect(await said('好\n<sticker>抱抱</sticker>', { ...him, links: { 'chat/sticker': false } })).toEqual([['好', '', '']])
  })
  it('可以一邊引用一邊傳；群聊裡算在說話的那位', async () => {
    const { lines } = readReply('<quote>晚安</quote><sticker>晚安</sticker>', him, ctx)
    expect(lines).toMatchObject([{ text: '', cite: '晚安', sticker: { id: 'night' } }])
    const group = { ...him, characterId: undefined, members: [{ id: 'c1', name: '陆沉', seed: 1 }, { id: 'c2', name: '小林', seed: 2 }] }
    expect(readReply('陆沉：困了\n小林：<sticker>抱抱</sticker>\n陆沉：走开', group, ctx).lines).toMatchObject([{ who: 'c1', text: '困了' }, { who: 'c2', sticker: { id: 'hug' } }, { who: 'c1', text: '走开' }])
  })
})
describe('給 AI 看的寫法', () => {
  const m = (from: 'me' | 'them', name: string): ChatMessage => ({ id: '1', at: 0, from, text: '', sticker: { name }, imageId: 'pic' })
  it('有名稱就只寫名稱，不附圖；沒有名稱才附圖', () => {
    expect(historyLine(m('me', '抱抱'))).toMatchObject({ content: '（发来一张表情包：抱抱）' })
    expect(historyLine(m('me', '抱抱')).imageId).toBeUndefined()
    expect(historyLine(m('me', '')).imageId).toBe('pic')
    expect(historyLine(m('them', '抱抱')).content).toBe('<sticker>抱抱</sticker>')
  })
})
describe('加表情', () => {
  it('清單：名稱在前在後、用什麼隔開都可以，重複的網址只留一個', () => {
    expect(readList('抱抱 https://a.test/1.gif\n翻白眼|https://a.test/2.png\nhttps://a.test/3.webp：猫猫\n没有网址\nhttps://a.test/1.gif')).toEqual([
      { name: '抱抱', url: 'https://a.test/1.gif' }, { name: '翻白眼', url: 'https://a.test/2.png' }, { name: '猫猫', url: 'https://a.test/3.webp' }])
  })
  it('檔名有意義才拿來當名稱', () => {
    expect(['抱抱.gif', 'good night.png', '猫猫_探头.webp'].map(nameFromFile)).toEqual(['抱抱', 'good night', '猫猫 探头'])
    expect(['IMG_1234.PNG', '微信图片_20240101.jpg', 'Screenshot 2026-01-01 at 10.00.png', '截图 12.png', '3f2a9c.webp', 'mmexport17.gif', '螢幕快照 2024.png'].map(nameFromFile)).toEqual(Array(7).fill(''))
  })
  it('讀 AI 取的名稱', () => {
    expect([...readNames('好的：\n1. 「抱抱」\n2、翻白眼。\n3: **猫猫**')]).toEqual([[1, '抱抱'], [2, '翻白眼'], [3, '猫猫']])
  })
  it('打的字剛好是名稱時提示，藏起來的那組不提示', () => {
    expect(stickersFor('抱抱！').map((x) => x.id)).toEqual(['hug'])
    expect(stickersFor('抱抱我')).toEqual([])
    packs.value = packs.value.map((p) => ({ ...p, hidden: true }))
    expect(stickersFor('抱抱')).toEqual([])
  })
})
