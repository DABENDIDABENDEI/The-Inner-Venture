import { describe, expect, it } from 'vitest'
import { isEmpty, parsePhone, readLock } from '../logic/parse'
import { readTime, sinceOf, spread, stampOf } from '../logic/when'

const now = new Date(2026, 11, 30, 20, 0).getTime()
const from = new Date(2026, 11, 29, 20, 0).getTime()
const at = (d: number, h: number, m = 0): number => new Date(2026, 11, d, h, m).getTime()
const read = (data: unknown) => parsePhone(`好的：\n${JSON.stringify(data)}`, { from, now }, '小雨')

describe('AI 寫的手機內容', () => {
  it('整理成備忘錄、照片、瀏覽記錄、聊天和密碼', () => {
    const news = read({
      lock: { code: '0412', hint: '第一次去海边' },
      memos: [{ title: '下班买', body: '牛奶\n\n  伞', pin: true, at: '2026-12-30 09:00' }, { body: '没有标题' }],
      photos: [{ what: '窗边的猫', note: '', at: '2026-12-30 12:00' }],
      web: [{ kind: 'page', text: '海边民宿', at: '2026-12-29 23:10' }, { kind: '?', text: '睡不着' }],
      chats: [{ name: '妈妈', at: '2026-12-30 18:00', lines: [{ me: false, text: '吃了吗' }, { me: true, text: '嗯' }, { me: true, text: '' }] }],
    })
    expect(news.lock).toEqual({ code: '0412', hint: '第一次去海边' })
    expect(news.memos).toEqual([{ title: '下班买', body: '牛奶\n伞', pinned: true, at: at(30, 9) }])
    expect(news.shots).toEqual([{ what: '窗边的猫', at: at(30, 12) }])
    expect(news.visits[0]).toEqual({ kind: 'page', text: '海边民宿', at: at(29, 23, 10) })
    expect(news.visits[1].kind).toBe('search')
    expect(news.chats).toEqual([{ name: '妈妈', at: at(30, 18), lines: [{ from: 'them', text: '吃了吗' }, { from: 'him', text: '嗯' }] }])
  })
  it('草稿、使用時間、歌、帳單、桌布，和藏起來的東西', () => {
    const news = read({
      lock: { code: '0412', hint: '那天', open: '4 月 12 日，第一次去海边', give: '0412 都猜不到？' },
      look: { tone: 'Mist', wall: '雨夜的窗' },
      draft: { old: ['我想你', ''], text: '晚安' },
      usage: { pickups: '63', note: '一直停在同一个对话', apps: [{ name: '浏览器', minutes: 20 }, { name: '信息', minutes: 124 }, { name: '相册', minutes: 0 }] },
      songs: [{ name: '晴天', artist: '周杰伦' }, { artist: '没有歌名' }],
      bills: [{ what: '花店', amount: '-128' }, { what: '没写金额', amount: 'x' }],
      photos: [{ what: '你的背影', gone: 99, secret: '怕你看到' }, { what: '晚霞', gone: 3 }],
      chats: [{ name: '小林', lines: [{ me: true, text: '其实我很怕', gone: true }, { me: false, text: '？', gone: true }] }],
    })
    // 解開前看得到的字裡不會有密碼。
    expect(news.lock).toEqual({ code: '0412', hint: '那天', open: '4 月 12 日，第一次去海边', give: '···· 都猜不到？' })
    expect(news.look).toEqual({ tone: 'mist', wall: '雨夜的窗' })
    expect(news.draft).toEqual({ text: '晚安', old: ['我想你'], at: now })
    expect(news.usage).toEqual({ at: now, pickups: 63, note: '一直停在同一个对话', apps: [{ name: '信息', minutes: 124 }, { name: '浏览器', minutes: 20 }] })
    expect(news.songs.map((s) => s.name)).toEqual(['晴天'])
    expect(news.bills.map((b) => [b.what, b.amount])).toEqual([['花店', -128]])
    expect(news.shots.map(({ gone, secret }) => [gone, secret])).toEqual([[29, '怕你看到'], [undefined, undefined]])
    expect(news.chats[0].lines.map((l) => l.gone)).toEqual([true, undefined])
  })
  it('和你的聊天不收；什麼都沒有就是空的', () => {
    expect(isEmpty(read({ chats: [{ name: ' 小雨 ', lines: [{ me: true, text: '在吗' }] }] }))).toBe(true)
    expect(isEmpty(parsePhone('我不想写', { from, now }, '小雨'))).toBe(true)
  })
  it('寫到一半被截斷，前面完整的留著', () => {
    const raw = JSON.stringify({ memos: [{ title: '一', body: '二' }], chats: [{ name: '妈妈', lines: [{ me: false, text: '吃了吗' }, { me: true, text: '还没' }] }] })
    const news = parsePhone(raw.slice(0, raw.indexOf('还没')), { from, now }, '小雨')
    expect(news.memos).toHaveLength(1)
    expect(news.chats[0].lines.map((l) => l.text)).toEqual(['吃了吗'])
  })
  it('時間寫錯、在未來或太早的，按順序排開', () => {
    const news = read({ web: [{ text: 'a', at: '2027-01-01 10:00' }, { text: 'b', at: '昨天' }, { text: 'c', at: '2026-12-01 10:00' }] })
    expect(news.visits.map((v) => v.at)).toEqual([0, 1, 2].map((i) => spread(i, 3, from, now)))
  })
})

describe('密碼和時間', () => {
  it('只收四位數字，提示裡寫出密碼就遮掉', () => {
    expect(readLock('1234', '是 1234 喔')).toEqual({ code: '1234', hint: '是 ···· 喔' })
    expect(readLock(1234, undefined)).toEqual({ code: '1234', hint: '' })
    for (const bad of ['123', '12345', '生日', '', undefined]) expect(readLock(bad, '')).toBeUndefined()
  })
  it('沒寫年份時不會跑到未來', () => {
    const jan = new Date(2027, 0, 2, 9, 0).getTime()
    expect(readTime('12-31 23:40', jan)).toBe(new Date(2026, 11, 31, 23, 40).getTime())
    expect(readTime('2026-12-31T23:40', jan)).toBe(new Date(2026, 11, 31, 23, 40).getTime())
    expect(readTime(stampOf(from), now)).toBe(from)
    expect(readTime('刚刚', now)).toBeUndefined()
  })
  it('第一次寫最近一週；之後從上次接著寫，最少一小時、最多一週', () => {
    const DAY = 86_400_000
    expect(sinceOf(undefined, now)).toBe(now - 7 * DAY)
    expect(sinceOf(now - DAY, now)).toBe(now - DAY)
    expect(sinceOf(now - 1000, now)).toBe(now - 3_600_000)
    expect(sinceOf(now - 30 * DAY, now)).toBe(now - 7 * DAY)
  })
})
