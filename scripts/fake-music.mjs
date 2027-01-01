// 測試用的假音樂：公開音源、網易雲和音檔都在這裡回，不連外面。自己的伺服器用真的 server/music-worker.js，只有它後面的網易雲是假的。
import { createDecipheriv } from 'node:crypto'
import worker from '../server/music-worker.js'

const CORS = { 'access-control-allow-origin': '*' }
export const SERVER = 'https://music.test'
const ALBUMS = ['水底电台', '月亮邮局', '夜航船']
const NAMES = ['水底', '月亮掉进水底', '小猫歌', '夜里的灯', '晚一点再睡', '第三次日落', '雨停之前', '邮差与海', '四月', '慢车', '云的背面', '一个很长很长很长很长很长很长很长的歌名用来看会不会被切掉']
/** 編號 1 開始；3 要付費，4 只能試聽，5 的網址是壞的。 */
export const songs = Array.from({ length: 160 }, (_, i) => ({
  id: i + 1, name: i < NAMES.length ? NAMES[i] : `第 ${i + 1} 首`, ar: [{ id: 9, name: '海月' }, ...(i % 4 === 3 ? [{ id: 10, name: '阿深' }] : [])],
  al: { id: 70 + (i % 3), name: ALBUMS[i % 3], picUrl: `http://p1.music.126.net/pic/${i % 3}.jpg` }, dt: 60_000,
}))
const LYRIC = Array.from({ length: 12 }, (_, i) => `[00:${String(i * 5).padStart(2, '0')}.00]${['水面很亮', '你在下面听', '把月亮放低一点'][i % 3]}`).join('\n')
const PLAYLISTS = [
  { id: 1001, name: '小鱼喜欢的音乐', trackCount: 150, specialType: 5, creator: { userId: 42, nickname: '小鱼' }, coverImgUrl: 'http://p1.music.126.net/pic/1.jpg' },
  { id: 1002, name: '睡前', trackCount: 8, creator: { userId: 42, nickname: '小鱼' }, coverImgUrl: null },
  { id: 1003, name: '下雨天听的歌', trackCount: 20, subscribed: true, creator: { userId: 77, nickname: '路人' }, coverImgUrl: 'http://p1.music.126.net/pic/2.jpg' },
]
const listOf = (id) => PLAYLISTS.find((x) => x.id === Number(id)) ?? { id: Number(id), name: '热歌榜', trackCount: 150, creator: { userId: 1, nickname: '网易云音乐' }, coverImgUrl: 'http://p1.music.126.net/pic/0.jpg' }

/** 60 秒、很小聲的單音。 */
const WAV = (() => {
  const [rate, seconds] = [8000, 60]
  const size = rate * seconds
  const out = Buffer.alloc(44 + size)
  out.write('RIFF', 0); out.writeUInt32LE(36 + size, 4); out.write('WAVEfmt ', 8)
  out.writeUInt32LE(16, 16); out.writeUInt16LE(1, 20); out.writeUInt16LE(1, 22); out.writeUInt32LE(rate, 24); out.writeUInt32LE(rate, 28); out.writeUInt16LE(1, 32); out.writeUInt16LE(8, 34)
  out.write('data', 36); out.writeUInt32LE(size, 40)
  for (let i = 0; i < size; i++) out[44 + i] = 128 + Math.round(4 * Math.sin(i / 6))
  return out
})()
export const wavFile = (name) => ({ name, mimeType: 'audio/wav', buffer: WAV })
const PIC = (n) => `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64"><rect width="64" height="64" fill="${['#8fb3d9', '#d9a8c4', '#a9c9a4'][n % 3]}"/><circle cx="32" cy="32" r="14" fill="#fff8"/></svg>`

/** 假的網易雲。state.qr 是下一次問二維碼要回的狀態；state.logged 是認得的 MUSIC_U。 */
function netease(state, path, data, cookie) {
  const logged = cookie.includes(`MUSIC_U=${state.logged}`)
  if (state.risk && path.includes('/login/qrcode/unikey')) return [{ code: 8821, message: '需要行为验证码验证' }]
  if (path.endsWith('/login/qrcode/unikey')) return [{ code: 200, unikey: 'fake-key' }]
  if (path.endsWith('/login/qrcode/client/login')) return state.qr === 803 ? [{ code: 803 }, [`MUSIC_U=${state.logged}; Path=/; HttpOnly`, '__csrf=abc; Path=/']] : [{ code: state.qr }]
  if (path.endsWith('/captcha/sent')) return [{ code: 200, data: true }]
  if (path.endsWith('/w/login/cellphone')) return data.captcha === '1234' && data.phone === '13800138000' ? [{ code: 200 }, [`MUSIC_U=${state.logged}; Path=/`, '__csrf=abc; Path=/']] : [{ code: 503, message: '验证码错误' }]
  if (path.endsWith('/account/get')) return [logged ? { code: 200, account: { id: 42 }, profile: { userId: 42, nickname: '小鱼', avatarUrl: 'http://p1.music.126.net/pic/2.jpg' } } : { code: 200, account: null, profile: null }]
  if (path.endsWith('/user/playlist')) return [{ code: 200, more: false, playlist: PLAYLISTS.slice(logged ? 0 : 1) }]
  if (path.endsWith('/playlist/detail')) { const list = listOf(data.id); return [{ code: 200, playlist: { ...list, trackIds: songs.slice(0, list.trackCount) } }] }
  if (path.endsWith('/song/detail')) return [{ code: 200, songs: JSON.parse(data.c).map((x) => songs.find((s) => s.id === Number(x.id)) ?? songs[0]) }]
  if (path.endsWith('/url/v1')) { const id = Number(data.ids.slice(1, -1)); return [{ code: 200, data: [{ id, url: id === 3 ? null : `http://m1.music.126.net/${id}.wav`, freeTrialInfo: id === 4 ? { start: 0, end: 30 } : null }] }] }
  if (path.endsWith('/song/lyric')) return [{ code: 200, lrc: { lyric: LYRIC }, tlyric: { lyric: '[00:00.00]The water is bright' } }]
  if (path.endsWith('/cloudsearch/pc')) return [{ code: 200, result: { songs: songs.slice(0, 12), playlists: PLAYLISTS.slice(2), albums: [{ id: 70, name: '水底电台', size: 9, picUrl: null, artist: { name: '海月' } }], artists: [{ id: 9, name: '海月', picUrl: 'http://p1.music.126.net/pic/0.jpg', musicSize: 88 }] } }]
  if (path.includes('/album/')) return [{ code: 200, album: { id: 70, name: '水底电台', picUrl: 'http://p1.music.126.net/pic/0.jpg', artist: { name: '海月' } }, songs: songs.slice(0, 9) }]
  if (path.endsWith('/artist/top/song')) return [{ code: 200, songs: songs.slice(0, 20) }]
  return [{ code: 200 }]
}
/** 網頁版的格式：第二把鑰匙測試時解不開，所以記住送出前的內容。 */
const lastWeb = new Map()
const seal = crypto.subtle.encrypt.bind(crypto.subtle)
crypto.subtle.encrypt = async (how, key, bytes) => {
  const text = new TextDecoder().decode(bytes)
  const out = await seal(how, key, bytes)
  const packed = Buffer.from(out).toString('base64')
  lastWeb.set(packed, lastWeb.get(text) ?? text)
  return out
}
function openSealed(body) {
  const web = lastWeb.get(new URLSearchParams(body).get('params'))
  if (web) return JSON.parse(web)
  const key = createDecipheriv('aes-128-ecb', 'e82ckenh8dichen8', null)
  const text = Buffer.concat([key.update(Buffer.from(new URLSearchParams(body).get('params'), 'hex')), key.final()]).toString()
  return JSON.parse(text.split('-36cd479b6b5-')[1])
}

/** 裝到頁面上。state：改了就換一種回應；asked：公開音源和自己的伺服器各被問了什麼。 */
export async function fakeMusic(page) {
  const state = { qr: 801, logged: 'f'.repeat(60), risk: false, status: 200, busy: 0, asked: [] }
  await page.route('https://music-api.gdstudio.xyz/**', (route) => {
    const q = new URL(route.request().url()).searchParams
    state.asked.push(Object.fromEntries(q))
    // 真的那個忙不過來時回 503，而且沒有 CORS 標頭。busy 是接下來幾次都這樣。
    if (state.status !== 200 || state.busy-- > 0) return route.fulfill({ status: state.status === 200 ? 503 : state.status, body: 'no' })
    const id = Number(q.get('id'))
    const json = {
      search: () => songs.slice(0, 12).map((x) => ({ id: x.id, name: x.name, artist: x.ar.map((a) => a.name), album: x.al.name, pic_id: `10995116284${x.id % 3}`, url_id: x.id, lyric_id: x.id, source: 'netease' })),
      url: () => ({ url: id === 3 ? '' : `http://m1.music.126.net/${id}.wav`, br: 320 }), lyric: () => ({ lyric: LYRIC }),
      playlist: () => { const list = listOf(id); return { playlist: { ...list, tracks: songs.slice(0, list.trackCount) } } },
    }[q.get('types')]()
    return route.fulfill({ json, headers: CORS })
  })
  // 網易雲官方的外部播放網址：真的會轉到放檔案的地方，這裡直接給檔案。要付費的歌會轉到 404 網頁。
  await page.route(/music\.126\.net|music\.163\.com\/song\/media\/outer/, (route) => {
    const url = new URL(route.request().url())
    const outer = Number(url.searchParams.get('id')?.replace('.mp3', '') ?? 0)
    if (outer) state.asked.push({ types: 'outer', id: String(outer) })
    if (outer === 3) return route.fulfill({ status: 404, contentType: 'text/html', body: '404' })
    const n = outer || Number(/(\d+)\.(wav|jpg)/.exec(url.pathname)?.[1] ?? 0)
    if (!outer && !url.pathname.endsWith('.wav')) return route.fulfill({ contentType: 'image/svg+xml', headers: CORS, body: PIC(n) })
    if (n === 5) return route.fulfill({ status: 403, body: '' })
    const [, from, to] = /bytes=(\d+)-(\d*)/.exec(route.request().headers().range ?? '') ?? []
    if (from === undefined) return route.fulfill({ contentType: 'audio/wav', headers: { 'accept-ranges': 'bytes' }, body: WAV })
    const end = to ? Number(to) : WAV.length - 1
    return route.fulfill({ status: 206, contentType: 'audio/wav', headers: { 'accept-ranges': 'bytes', 'content-range': `bytes ${from}-${end}/${WAV.length}` }, body: WAV.subarray(Number(from), end + 1) })
  })
  globalThis.fetch = async (url, init = {}) => {
    const { pathname, hostname } = new URL(url)
    if (state.blockDesktop && pathname.startsWith('/eapi/')) return Response.json({ code: -460, message: '网络环境存在风险' })
    if (hostname === '163cn.tv') return new Response(null, { status: 302, headers: { location: 'https://y.music.163.com/m/playlist?id=1003' } })
    const [body, cookies = []] = netease(state, pathname, openSealed(init.body), init.headers.Cookie ?? '')
    return new Response(JSON.stringify(body), { headers: cookies.map((x) => ['set-cookie', x]) })
  }
  // 剛建立、還沒貼程式碼的 Worker；和打錯網址、連不上的。
  await page.route('https://hello.test/**', (route) => route.fulfill({ headers: { 'access-control-allow-origin': '*' }, body: 'Hello World!' }))
  await page.route('https://nobody.test/**', (route) => route.abort())
  await page.route(`${SERVER}/**`, async (route) => {
    const asked = route.request()
    state.asked.push({ path: new URL(asked.url()).pathname, url: asked.url() })
    const answer = await worker.fetch(new Request(asked.url(), { method: asked.method(), headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: asked.postData() ?? undefined }))
    return route.fulfill({ status: answer.status, headers: Object.fromEntries(answer.headers), body: await answer.text() })
  })
  return state
}

/** 搜尋、播一首、暫停，再收藏三首：給其他測試和截圖一個聽過歌的樣子。 */
export async function listenOnce(page, base) {
  await page.goto(`${base}#/app/music/home?q=${encodeURIComponent('水底')}`)
  const rows = page.locator('[data-screen=music-search] [data-part=list-row]')
  await rows.first().waitFor()
  for (const i of [1, 5, 0]) await rows.nth(i).getByRole('button', { name: '收藏', exact: true }).click()
  await rows.first().getByRole('button').first().click()
  await page.locator('[data-screen=music-player] [data-current=true], [data-screen=music-player] .cur').first().waitFor()
  await page.getByRole('button', { name: /^(暂停|暫停)$/ }).click()
  await page.waitForTimeout(200)
}
