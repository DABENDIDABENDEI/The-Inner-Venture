// @vitest-environment node
// 給使用者貼到 Cloudflare 的音樂伺服器：包裝格式、被擋時換管道、不洩漏登入資訊。
import { createCipheriv, createDecipheriv, createHash } from 'node:crypto'
import { afterEach, describe, expect, it, vi } from 'vitest'
import worker, { aesEcb, md5, seal, sealWeb } from '../server/music-worker.js'

const COOKIE = 'deviceId=ABC; NMTID=00Oz; MUSIC_U=secret'
const ask = (path: string, form: Record<string, string> = {}) => worker.fetch(new Request(`https://w.test${path}`, { method: 'POST', body: new URLSearchParams(form) }))
interface Sent { url: string; cookie: string }
function netease(answer: (url: string) => unknown, headers: Record<string, string> = {}): Sent[] {
  const sent: Sent[] = []
  vi.stubGlobal('fetch', async (url: string, init: { headers: Record<string, string> }) => {
    sent.push({ url: String(url), cookie: init.headers.Cookie })
    return Response.json(answer(String(url)), { headers })
  })
  return sent
}
afterEach(() => { vi.unstubAllGlobals() })

describe('包裝格式', () => {
  it('md5、AES 和標準的一樣', () => {
    const key = Buffer.from('e82ckenh8dichen8')
    for (const size of [0, 1, 15, 16, 17, 55, 56, 64, 500]) {
      const bytes = Uint8Array.from({ length: size }, (_, i) => (i * 7 + size) & 255)
      expect(Buffer.from(md5(bytes)).toString('hex')).toBe(createHash('md5').update(bytes).digest('hex'))
      const real = createCipheriv('aes-128-ecb', key, null)
      expect(Buffer.from(aesEcb(bytes, key)).toString('hex')).toBe(Buffer.concat([real.update(bytes), real.final()]).toString('hex'))
    }
  })
  it('桌面版：解開後是路徑、內容、檢查碼', () => {
    const open = createDecipheriv('aes-128-ecb', 'e82ckenh8dichen8', null)
    const text = Buffer.concat([open.update(Buffer.from(seal('/api/x', { a: '月亮' }), 'hex')), open.final()]).toString()
    expect(text.split('-36cd479b6b5-').slice(0, 2)).toEqual(['/api/x', '{"a":"月亮"}'])
  })
  it('網頁版：每次的鑰匙不同，長度固定', async () => {
    const [a, b] = [await sealWeb({ a: 1 }), await sealWeb({ a: 1 })]
    expect(a.params).not.toBe(b.params)
    expect(a.encSecKey).toMatch(/^[0-9a-f]{256}$/)
  })
})

describe('轉達', () => {
  it('被擋下來就換網頁版的管道再問一次', async () => {
    const sent = netease((url) => (url.includes('/eapi/') ? { code: -460 } : { code: 200, data: [{ url: 'x' }] }))
    expect(await (await ask('/song/url/v1', { id: '5', cookie: COOKIE })).json()).toEqual({ code: 200, data: [{ url: 'x' }] })
    expect(sent.map((x) => new URL(x.url).pathname)).toEqual(['/eapi/song/enhance/player/url/v1', '/weapi/song/enhance/player/url/v1'])
    expect(sent.every((x) => x.cookie.includes('MUSIC_U=secret') && x.cookie.includes('NMTID=00Oz'))).toBe(true)
  })
  it('網頁版回了加密過的內容，改問桌面版', async () => {
    const sent = netease((url) => (url.includes('/weapi/') ? { result: 'A1B2C3' } : { code: 200, data: [] }))
    expect(await (await ask('/song/url/v1', { id: '5', crypto: 'weapi' })).json()).toEqual({ code: 200, data: [] })
    expect(sent).toHaveLength(2)
    netease(() => ({ result: 'A1B2C3' }))
    expect(await (await ask('/lyric', { id: '5' })).json()).toMatchObject({ code: 502 })
  })
  it('兩邊都被擋時照實回報', async () => {
    netease(() => ({ code: -460 }))
    expect(await (await ask('/lyric', { id: '5' })).json()).toEqual({ code: -460 })
  })
  it('手機登入只收驗證碼', async () => {
    const sent = netease(() => ({ code: 200 }), { 'set-cookie': 'MUSIC_U=new; Path=/' })
    expect((await (await ask('/login/cellphone', { phone: '138', password: 'x' })).json()).code).toBe(400)
    expect(sent).toHaveLength(0)
    expect((await (await ask('/login/cellphone', { phone: '138', captcha: '1234' })).json()).cookie).toContain('MUSIC_U=new')
  })
  it('連不上時不回傳也不記錄任何內容', async () => {
    const said = ['log', 'warn', 'error'].map((x) => vi.spyOn(console, x as 'log'))
    vi.stubGlobal('fetch', async () => { throw new Error(COOKIE) })
    const res = await ask('/lyric', { id: '5', cookie: COOKIE })
    expect([res.status, JSON.stringify(await res.json()).includes('secret')]).toEqual([502, false])
    for (const spy of said) expect(spy).not.toHaveBeenCalled()
  })
  it('短網址只打開 163cn.tv，只回網易雲的網址', async () => {
    const opened: string[] = []
    vi.stubGlobal('fetch', async (url: URL) => { opened.push(url.href); return new Response(null, { status: 302, headers: { Location: 'https://evil.test/' } }) })
    expect((await (await ask('/link', { url: 'https://163cn.tv/abc' })).json()).code).toBe(400)
    expect((await (await ask('/link', { url: 'http://169.254.169.254/' })).json()).code).toBe(400)
    expect(opened).toEqual(['https://163cn.tv/abc'])
  })
  it('沒有這個功能的網址回 404，瀏覽器的預先詢問會通過', async () => {
    expect((await ask('/like')).status).toBe(404)
    const res = await worker.fetch(new Request('https://w.test/lyric', { method: 'OPTIONS' }))
    expect([res.status, res.headers.get('access-control-allow-origin')]).toEqual([204, '*'])
  })
})
