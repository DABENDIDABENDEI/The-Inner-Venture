import { createHash } from 'node:crypto'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { keepLogin } from '../data/account'
import { cleanServer } from '../data/settings'
import { askJson } from '../data/sources/http'
import { makeLine } from '../data/sources/line'
import { publicSource } from '../data/sources/publicSource'
import { relatedArtists } from '../logic/charts'
import { coverOf, picUrl, sized } from '../logic/covers'
import { listLink, parseLink, readRef, shortLink, songLink } from '../logic/links'
import { parseLrc } from '../logic/lrc'
import { md5 } from '../logic/md5'
import { dropFrom, insertNext, startQueue, step } from '../logic/queue'
import { toPlaylist, toTracks } from '../logic/raw'
import { fromFileName, readTags } from '../logic/tags'
import type { Track } from '../types'

const track = (id: string, artist = ''): Track => ({ id, title: id, artist, duration: 0, cover: 0 })
const code = (run: () => unknown): string => { try { run(); return '' } catch (err) { return (err as { code: string }).code } }

describe('網易雲連結', () => {
  it('電腦版、手機版、連著分享文字的都認得', () => {
    expect(parseLink('https://music.163.com/#/playlist?id=24381616')).toEqual({ type: 'pl', id: '24381616' })
    expect(parseLink('分享歌单: 睡前 https://y.music.163.com/m/playlist?id=123456&userid=42 (来自@网易云音乐)')).toEqual({ type: 'pl', id: '123456' })
    expect(parseLink('https://music.163.com/playlist/123456/42/?userid=9')).toEqual({ type: 'pl', id: '123456' })
    expect(parseLink('https://music.163.com/#/album?id=77')).toEqual({ type: 'al', id: '77' })
    expect(parseLink('https://y.music.163.com/m/user?id=42')).toEqual({ type: 'us', id: '42' })
    expect(parseLink('https://music.163.com/#/discover/toplist?id=3778678')).toEqual({ type: 'pl', id: '3778678' })
    expect(parseLink(' 3778678 ')).toEqual({ type: 'pl', id: '3778678' })
  })
  it('短網址和別的網站分開說明', () => {
    expect(shortLink('看看 http://163cn.tv/aB3x')).toBe('http://163cn.tv/aB3x')
    expect(code(() => parseLink('http://163cn.tv/aB3x'))).toBe('short')
    expect(code(() => parseLink('https://music.163.com.evil.test/playlist?id=123456'))).toBe('link')
    expect(code(() => parseLink('https://music.163.com/#/song?id=5'))).toBe('link')
  })
  it('分享用的連結', () => {
    expect(songLink('n:5')).toBe('https://music.163.com/song?id=5')
    expect(songLink('f:abc')).toBeUndefined()
    expect(listLink('al:7')).toBe('https://music.163.com/album?id=7')
    expect(readRef('xx:1')).toBeUndefined()
  })
})

describe('歌詞檔', () => {
  it('照時間排好、配上翻譯、去掉開頭的製作名單', () => {
    const lines = parseLrc('[00:00.00]作词 : 海月\n[00:01.00]作曲 : 海月\n[00:20.50][00:05.00]水面很亮\n[00:10.12]你说：别走\n[00:12.00]\n', '[00:05.00]The water is bright\n[00:10.12]你说：别走')
    expect(lines).toEqual([{ at: 5, text: '水面很亮', sub: 'The water is bright' }, { at: 10.12, text: '你说：别走' }, { at: 20.5, text: '水面很亮' }])
  })
  it('歌尾和中間的製作名單也不算歌詞，對唱的名字和對白留著', () => {
    const lines = ['小鱼：', '你说：别走', '吉他 : 阿树', '和音编写及演唱： 小手，小鱼', '人声&音频剪辑： 海月', '制作人 PRODUCER: 海月 MOON', '词 Lyrics : 海月', '未经著作权人许可，不得使用', '听见吉他的声音']
    expect(parseLrc(['水面很亮', ...lines].map((x, i) => `[00:${10 + i}.00]${x}`).join('\n')).map((l) => l.text)).toEqual(['水面很亮', '小鱼：', '你说：别走', '听见吉他的声音'])
  })
  it('沒有時間的當作沒有', () => expect(parseLrc('水面很亮\n你在下面听')).toEqual([]))
})

describe('播放清單', () => {
  const list = ['a', 'b', 'c', 'd'].map((x) => track(x))
  it('到底了回到第一首；單曲循環只有自己按才換', () => {
    const q = startQueue(list, 'd', 'list')
    expect(step(q, 1, false)).toBe(0)
    expect(step({ ...q, mode: 'one' }, 1, false)).toBe(3)
    expect(step({ ...q, mode: 'one' }, 1, true)).toBe(0)
    for (const r of [0, 0.5, 0.99]) expect(step({ ...q, mode: 'shuffle' }, 1, true, () => r)).not.toBe(3)
  })
  it('插播和拿掉不影響正在播的', () => {
    const q = startQueue(list, 'c', 'list')
    const next = insertNext(q, track('a'))
    expect([next.tracks.map((x) => x.id).join(''), next.tracks[next.index].id]).toEqual(['bcad', 'c'])
    const less = dropFrom(q, 'a')
    expect(less.tracks[less.index].id).toBe('c')
  })
  it('太長的清單只留目前這首前後', () => {
    const q = startQueue(Array.from({ length: 2000 }, (_, i) => track(String(i))), '1500', 'list')
    expect([q.tracks.length, q.tracks[q.index].id]).toEqual([500, '1500'])
  })
})

describe('網易雲的資料', () => {
  it('歌：毫秒換成秒、圖片換成 https、沒有名字的不列', () => {
    expect(toTracks([{ id: 5, name: '水底', ar: [{ name: '海月' }, { name: '阿深' }], al: { name: '电台', picUrl: 'http://p1.music.126.net/a.jpg' }, dt: 60_400 }, { id: 6 }]))
      .toMatchObject([{ id: 'n:5', title: '水底', artist: '海月 / 阿深', album: '电台', duration: 60, pic: 'https://p1.music.126.net/a.jpg' }])
  })
  it('分得出喜歡的、自己建的、收藏的', () => {
    const role = (extra: object) => toPlaylist({ id: 1, name: 'x', creator: { userId: 42 }, ...extra }, '42').role
    expect([role({ specialType: 5 }), role({}), role({ creator: { userId: 7 } }), role({ specialType: 5, creator: { userId: 7 } })]).toEqual(['liked', 'created', 'followed', 'followed'])
  })
  it('搜尋的就是歌手時給歌手卡，其他歌手放進相關搜尋', () => {
    const got = relatedArtists([track('1', '海月'), track('2', '海月 / 阿深')], '海月')
    expect([got.exact?.name, got.others]).toEqual(['海月', ['阿深']])
    expect(relatedArtists([track('1', '海月')], '水底').exact).toBeUndefined()
  })
})

describe('封面圖', () => {
  it('md5 和標準的一樣', () => {
    for (const text of ['', 'a', 'x'.repeat(55), 'x'.repeat(64), '月亮']) {
      expect(Buffer.from(md5(new TextEncoder().encode(text))).toString('hex')).toBe(createHash('md5').update(text).digest('hex'))
    }
  })
  it('只對網易雲的圖指定大小，沒有圖就用漸層', () => {
    expect(sized('https://p1.music.126.net/a.jpg?param=1y1', 48)).toBe('https://p1.music.126.net/a.jpg?param=100y100')
    expect(sized('https://a.test/a.jpg', 48)).toBe('https://a.test/a.jpg')
    expect(coverOf({ cover: 0 })).not.toContain('url(')
    expect(picUrl('109951165796416308')).toMatch(/^https:\/\/p3\.music\.126\.net\/[\w-]{22}==\/109951165796416308\.jpg$/)
    expect(picUrl('')).toBeUndefined()
  })
})

describe('自己的音樂檔', () => {
  it('讀檔案裡的歌名、歌手、歌詞', () => {
    const frame = (id: string, body: number[]) => [...Buffer.from(id), 0, 0, 0, body.length, 0, 0, ...body]
    const utf8 = (text: string) => [3, ...Buffer.from(text)]
    const body = [...frame('TIT2', utf8('水底')), ...frame('TPE1', utf8('海月')), ...frame('USLT', [3, 1, 1, 1, 0, ...Buffer.from('[00:01.00]水面很亮')])]
    expect(readTags(Uint8Array.from([...Buffer.from('ID3'), 3, 0, 0, 0, 0, 0, body.length, ...body]))).toEqual({ title: '水底', artist: '海月', lyric: '[00:01.00]水面很亮' })
    expect(readTags(Uint8Array.from([1, 2, 3, 4]))).toEqual({})
  })
  it('沒有標籤時看檔名', () => {
    expect(fromFileName('01. 海月 - 水底.mp3')).toEqual({ artist: '海月', title: '水底' })
    expect(fromFileName('我录的歌.wav')).toEqual({ title: '我录的歌' })
  })
})

describe('登入和伺服器', () => {
  it('只留認得帳號的項目', () => {
    expect(keepLogin('os=pc; MUSIC_U=abc; Path=/; __csrf=x1; NMTID=00Oz; other=1')).toBe('MUSIC_U=abc; __csrf=x1; NMTID=00Oz')
    expect(keepLogin('MUSIC_U=abc;Max-Age=1; HTTPOnly;__csrf=x1')).toBe('MUSIC_U=abc; __csrf=x1')
    expect(keepLogin('NMTID=00Oz')).toBe('')
  })
  it('網址補上 https、去掉斜線', () => {
    expect(cleanServer(' my-music.name.workers.dev/ ')).toBe('https://my-music.name.workers.dev')
    expect(cleanServer('192.168.1.5:3000')).toBe('http://192.168.1.5:3000')
    expect([cleanServer('abc'), cleanServer('')]).toEqual(['', ''])
  })
})

describe('向音源要資料', () => {
  afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers() })
  const answers = (...list: number[]) => {
    const fetched = vi.fn(async () => new Response('{"ok":true}', { status: list.shift() ?? 200 }))
    vi.stubGlobal('fetch', fetched)
    vi.useFakeTimers()
    return fetched
  }
  const run = async (tries?: number): Promise<unknown> => {
    const out = askJson('https://x.test', { tries }).catch((err: { code: string }) => err.code)
    await vi.runAllTimersAsync()
    return out
  }
  it('忙不過來時隔一下再試，試夠了才說不行', async () => {
    const twice = answers(503, 503, 200)
    expect(await run(4)).toEqual({ ok: true })
    expect(twice).toHaveBeenCalledTimes(3)
    const never = answers(503, 503, 503)
    expect(await run(3)).toBe('server')
    expect(never).toHaveBeenCalledTimes(3)
  })
  it('503 沒帶 CORS 標頭時瀏覽器只說連不上，一樣再試；逾時就不試了', async () => {
    const blocked = vi.fn(async () => { if (blocked.mock.calls.length < 3) throw new TypeError('Failed to fetch'); return new Response('{"ok":true}') })
    vi.stubGlobal('fetch', blocked)
    vi.useFakeTimers()
    expect(await run(4)).toEqual({ ok: true })
    const slow = vi.fn(async () => { throw new DOMException('slow', 'TimeoutError') })
    vi.stubGlobal('fetch', slow)
    expect(await run(4)).toBe('server')
    expect(slow).toHaveBeenCalledTimes(1)
  })
  it('次數用完了不再試；沒說要重試的只問一次', async () => {
    const limit = answers(429)
    expect(await run(4)).toBe('limit')
    expect(limit).toHaveBeenCalledTimes(1)
    const once = answers(503)
    expect(await run()).toBe('server')
    expect(once).toHaveBeenCalledTimes(1)
  })
})

describe('排隊問公開音源', () => {
  const later = () => { let done!: (v: string) => void; const run = vi.fn(() => new Promise<string>((ok) => { done = ok })); return { run, done: (v: string) => done(v) } }
  const settle = () => new Promise((ok) => setTimeout(ok))
  it('一次只問一個，要播的先問', async () => {
    const inLine = makeLine()
    const [list, lyric, url] = [later(), later(), later()]
    const first = inLine('list', list.run)
    await settle()
    const all = [first, inLine('lyric', lyric.run), inLine('url', url.run)]
    expect([list, lyric, url].map((x) => x.run.mock.calls.length)).toEqual([1, 0, 0])
    list.done('list')
    await settle()
    expect([lyric, url].map((x) => x.run.mock.calls.length)).toEqual([0, 1])
    url.done('url')
    await settle()
    lyric.done('lyric')
    expect(await Promise.all(all)).toEqual(['list', 'lyric', 'url'])
  })
  it('同時來的也讓要播的先', async () => {
    const inLine = makeLine()
    const order: string[] = []
    await Promise.all((['lyric', 'url'] as const).map((slot) => inLine(slot, async () => { order.push(slot) })))
    expect(order).toEqual(['url', 'lyric'])
  })
  it('換了搜尋的字，之前的就不等了', async () => {
    const inLine = makeLine()
    const signals: AbortSignal[] = []
    const search = (word: string) => inLine('search', (signal) => { signals.push(signal); return new Promise<string>((ok, no) => { signal.addEventListener('abort', () => no(new Error('stopped'))); if (word === 'c') ok(word) }) }).catch((err: Error) => err.message)
    const first = search('a')
    await settle()
    expect(await Promise.all([first, search('b'), search('c')])).toEqual(['stopped', 'replaced', 'c'])
    expect(signals).toHaveLength(2)
  })
  it('失敗了後面的照樣問', async () => {
    const inLine = makeLine()
    const bad = inLine('list', () => Promise.reject(new Error('no'))).catch(() => 'no')
    expect([await bad, await inLine('lyric', async () => 'ok')]).toEqual(['no', 'ok'])
  })
})

describe('不登入時播歌', () => {
  const song = track('n:5')
  const asked = (reply: () => Response) => { const got = vi.fn(async () => reply()); vi.stubGlobal('fetch', got); return got }
  it('先走官方的播放網址，不問公開音源', async () => {
    const got = asked(() => Response.json({}))
    expect(await publicSource.play(song)).toEqual({ url: 'https://music.163.com/song/media/outer/url?id=5.mp3' })
    expect(got).not.toHaveBeenCalled()
  })
  it('放不出來才問公開音源；沒有就說原因', async () => {
    asked(() => Response.json({ url: 'http://m1.music.126.net/5.mp3' }))
    expect(await publicSource.play(song, true)).toEqual({ url: 'https://m1.music.126.net/5.mp3' })
    asked(() => Response.json({ url: '' }))
    await expect(publicSource.play(song, true)).rejects.toMatchObject({ code: 'paid' })
    asked(() => new Response('{"error":1}', { status: 404 }))
    await expect(publicSource.play(song, true)).rejects.toMatchObject({ code: expect.stringMatching(/gone|paid/) })
  })
})
