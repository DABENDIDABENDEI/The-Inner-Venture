// baby机 音樂伺服器：貼到 Cloudflare Workers 就能用，不用改任何東西（步驟見 docs/music-server.md）。
// 網頁不能直接連網易雲，要有一個自己的伺服器幫忙轉達。它只做轉達：不保存、不記錄任何內容，登入資訊只存在你的手機上。
// 網址和參數跟 NeteaseCloudMusicApi 一樣，已經有那種伺服器的人不需要這一個。

/** 只給自己的網站用時，改成網站的網址，例如 'https://example.github.io'。 */
const ALLOW_ORIGIN = '*'

const API = 'https://interfacepc.music.163.com'
const WEB = 'https://music.163.com'
const EAPI_KEY = 'e82ckenh8dichen8'
const CLIENT = { os: 'pc', appver: '3.1.17.204416', osver: 'Microsoft-Windows-10-Professional-build-19045-64bit', channel: 'netease' }
const USER_AGENT = 'Mozilla/5.0 (Windows NT 10.0; WOW64) AppleWebKit/537.36 (KHTML, like Gecko) Safari/537.36 Chrome/91.0.4472.164 NeteaseMusicDesktop/3.1.17.204416'
const WEB_AGENT = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36'
/** 網易雲覺得這個網路有風險時回的代號。換另一種管道再問一次，常常就過了。 */
const BLOCKED = [-460, -462, -7]
/** 分享用的短網址。只打開這個網站，也只回網易雲自己的網址。 */
const SHORT = '163cn.tv'
const LINK_HOSTS = ['music.163.com', 'y.music.163.com']

const text = new TextEncoder()
const hex = (bytes) => Array.from(bytes, (n) => n.toString(16).padStart(2, '0')).join('')

// ── MD5（Workers 以外的地方沒有內建，所以自己算） ──
const SHIFT = [7, 12, 17, 22, 5, 9, 14, 20, 4, 11, 16, 23, 6, 10, 15, 21]
const SINES = Array.from({ length: 64 }, (_, i) => Math.floor(Math.abs(Math.sin(i + 1)) * 2 ** 32) >>> 0)

export function md5(bytes) {
  const size = ((bytes.length + 8) >> 6) + 1
  const block = new Uint8Array(size * 64)
  block.set(bytes)
  block[bytes.length] = 0x80
  const view = new DataView(block.buffer)
  view.setUint32(block.length - 8, bytes.length * 8, true)
  view.setUint32(block.length - 4, Math.floor(bytes.length / 2 ** 29), true)
  const state = [0x67452301, 0xefcdab89, 0x98badcfe, 0x10325476]
  for (let at = 0; at < block.length; at += 64) {
    let [a, b, c, d] = state
    for (let i = 0; i < 64; i++) {
      const round = i >> 4
      let f
      let g
      if (round === 0) { f = (b & c) | (~b & d); g = i }
      else if (round === 1) { f = (d & b) | (~d & c); g = 5 * i + 1 }
      else if (round === 2) { f = b ^ c ^ d; g = 3 * i + 5 }
      else { f = c ^ (b | ~d); g = 7 * i }
      const sum = (a + f + SINES[i] + view.getUint32(at + (g % 16) * 4, true)) | 0
      const turn = SHIFT[round * 4 + (i % 4)]
      a = d
      d = c
      c = b
      b = (b + ((sum << turn) | (sum >>> (32 - turn)))) | 0
    }
    state[0] = (state[0] + a) | 0
    state[1] = (state[1] + b) | 0
    state[2] = (state[2] + c) | 0
    state[3] = (state[3] + d) | 0
  }
  const out = new DataView(new ArrayBuffer(16))
  state.forEach((n, i) => out.setInt32(i * 4, n, true))
  return new Uint8Array(out.buffer)
}

// ── AES-128-ECB ──
const double = (n) => ((n << 1) ^ (n & 0x80 ? 0x1b : 0)) & 0xff
const SBOX = (() => {
  const box = new Uint8Array(256)
  let p = 1
  let q = 1
  do {
    p ^= double(p)
    q ^= q << 1
    q ^= q << 2
    q ^= q << 4
    q &= 0xff
    if (q & 0x80) q ^= 0x09
    const x = q ^ ((q << 1) | (q >> 7)) ^ ((q << 2) | (q >> 6)) ^ ((q << 3) | (q >> 5)) ^ ((q << 4) | (q >> 4))
    box[p] = (x & 0xff) ^ 0x63
  } while (p !== 1)
  box[0] = 0x63
  return box
})()

function expandKey(key) {
  const keys = new Uint8Array(176)
  keys.set(key)
  let rcon = 1
  for (let i = 16; i < 176; i += 4) {
    let word = keys.slice(i - 4, i)
    if (i % 16 === 0) {
      word = Uint8Array.of(SBOX[word[1]] ^ rcon, SBOX[word[2]], SBOX[word[3]], SBOX[word[0]])
      rcon = double(rcon)
    }
    for (let j = 0; j < 4; j++) keys[i + j] = keys[i - 16 + j] ^ word[j]
  }
  return keys
}

const mixed = new Uint8Array(16)
function encryptBlock(out, at, keys) {
  for (let i = 0; i < 16; i++) out[at + i] ^= keys[i]
  for (let round = 1; round <= 10; round++) {
    for (let i = 0; i < 16; i++) mixed[i] = SBOX[out[at + ((i + (i & 3) * 4) & 15)]]
    for (let c = 0; c < 16; c += 4) {
      const a = mixed[c]
      const all = a ^ mixed[c + 1] ^ mixed[c + 2] ^ mixed[c + 3]
      for (let i = 0; i < 4 && round < 10; i++) {
        const next = i === 3 ? a : mixed[c + i + 1]
        out[at + c + i] = mixed[c + i] ^ all ^ double(mixed[c + i] ^ next)
      }
    }
    if (round === 10) out.set(mixed, at)
    for (let i = 0; i < 16; i++) out[at + i] ^= keys[round * 16 + i]
  }
}

export function aesEcb(bytes, key) {
  const pad = 16 - (bytes.length % 16)
  const out = new Uint8Array(bytes.length + pad).fill(pad)
  out.set(bytes)
  const keys = expandKey(key)
  for (let i = 0; i < out.length; i += 16) encryptBlock(out, i, keys)
  return out
}

/** 網易雲桌面版用的包裝格式。 */
export function seal(path, data) {
  const json = JSON.stringify(data)
  const digest = hex(md5(text.encode(`nobody${path}use${json}md5forencrypt`)))
  return hex(aesEcb(text.encode(`${path}-36cd479b6b5-${json}-36cd479b6b5-${digest}`), text.encode(EAPI_KEY))).toUpperCase()
}

// ── 網易雲網頁版用的包裝格式：AES-CBC 兩次，第二次的鑰匙用 RSA 包起來 ──
const WEB_KEY = '0CoJUm6Qyw8W8jud'
const WEB_IV = text.encode('0102030405060708')
const RSA_N = BigInt('0xe0b509f6259df8642dbc35662901477df22677ec152b5ff68ace615bb7b725152b3ab17a876aea8a5aa76d2e417629ec4ee341f56135fccf695280104e0312ecbda92557c93870114af6c9d05c4f7f0c3685b7a46bee255932575cce10b424d813cfe4875d3e82047b97ddef52741d546b8e289dc6935b3ece0462db0a22b8e7')
const LETTERS = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'

async function aesCbc(plain, key) {
  const made = await crypto.subtle.importKey('raw', text.encode(key), 'AES-CBC', false, ['encrypt'])
  const bytes = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-CBC', iv: WEB_IV }, made, text.encode(plain)))
  let out = ''
  for (const n of bytes) out += String.fromCharCode(n)
  return btoa(out)
}
/** secret 的 65537 次方除以 RSA_N 的餘數。 */
function rsa(secret) {
  const base = BigInt(`0x${hex(text.encode([...secret].reverse().join('')))}`)
  let n = base
  for (let i = 0; i < 16; i++) n = (n * n) % RSA_N
  return ((n * base) % RSA_N).toString(16).padStart(256, '0')
}
export async function sealWeb(data, secret = Array.from(crypto.getRandomValues(new Uint8Array(16)), (n) => LETTERS[n % 62]).join('')) {
  return { params: await aesCbc(await aesCbc(JSON.stringify(data), WEB_KEY), secret), encSecKey: rsa(secret) }
}

// ── 問網易雲 ──
/** 使用者的登入資訊每次由手機帶過來，用完就丟。 */
function cookiesOf(query) {
  const own = Object.fromEntries((query.cookie ?? '').split(';').map((x) => x.trim().split(/=(.*)/s)).filter((x) => x[0] && x[1]).map(([k, v]) => [k, v]))
  const all = { ...CLIENT, deviceId: own.deviceId ?? '', versioncode: '140', buildver: String(Math.floor(Date.now() / 1000)), resolution: '1920x1080', requestId: `${Date.now()}_${String(Math.floor(Math.random() * 1000)).padStart(4, '0')}`, __csrf: own.__csrf ?? '' }
  for (const key of ['MUSIC_U', 'NMTID']) if (own[key]) all[key] = own[key]
  return all
}

/** 桌面版的管道。 */
const byDesktop = (path, data, cookies) => ({
  url: `${API}/eapi/${path.slice('/api/'.length)}`, agent: USER_AGENT, cookies, form: { params: seal(path, { ...data, e_r: false, header: cookies }) },
})
/** 網頁版的管道。 */
const byWeb = async (path, data, cookies) => ({
  url: `${WEB}/weapi/${path.slice('/api/'.length)}`, agent: WEB_AGENT, cookies: { ...cookies, __remember_me: 'true' }, referer: WEB,
  form: await sealWeb({ ...data, e_r: false, csrf_token: cookies.__csrf }),
})
async function send({ url, agent, cookies, referer, form }, ip) {
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': agent, ...(referer ? { Referer: referer } : {}),
      Cookie: Object.entries(cookies).map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`).join('; '),
      // 網易雲看到的是使用這支手機的人自己的網路，不是伺服器的。
      ...(ip ? { 'X-Real-IP': ip, 'X-Forwarded-For': ip } : {}),
    },
    body: new URLSearchParams(form),
  })
  // 偶爾會回加密過或不是 JSON 的內容，當作沒有答案。
  const body = await res.json().catch(() => undefined)
  const readable = typeof body?.code === 'number'
  return { readable, body: readable ? body : { code: 502, message: 'unreadable' }, cookies: res.headers.getSetCookie?.() ?? [] }
}
/** 網址帶 crypto=weapi 就先走網頁版。被擋下來或看不懂時換另一種管道再試一次。 */
async function ask(path, data, { query, ip }) {
  const ways = query.crypto === 'weapi' ? [byWeb, byDesktop] : [byDesktop, byWeb]
  const cookies = cookiesOf(query)
  const first = await send(await ways[0](path, data, cookies), ip)
  if (first.readable && !BLOCKED.includes(first.body.code)) return first
  return send(await ways[1](path, data, cookies), ip)
}
const pass = (path, data) => async (ctx) => (await ask(typeof path === 'function' ? path(ctx.query) : path, data(ctx.query), ctx)).body
const onWeb = (ctx) => ({ ...ctx, query: { ...ctx.query, crypto: 'weapi' } })
const viaWeb = (path, data) => (ctx) => pass(path, data)(onWeb(ctx))
const songsById = (ids) => ({ c: JSON.stringify(ids.map((id) => ({ id: Number(id) }))) })
const page = (q, limit) => ({ limit: Number(q.limit) || limit, offset: Number(q.offset) || 0 })

async function openLink({ query }) {
  let url = new URL(query.url)
  for (let i = 0; i < 4 && url.hostname === SHORT; i++) {
    const next = (await fetch(url, { redirect: 'manual', headers: { 'User-Agent': USER_AGENT } })).headers.get('Location')
    if (!next) break
    url = new URL(next, url)
  }
  return LINK_HOSTS.includes(url.hostname) ? { code: 200, url: url.href } : { code: 400, message: 'unsupported link' }
}

export const ROUTES = {
  '/': async () => ({ code: 200, name: 'baby-music', version: 1 }),
  '/login/qr/key': async (ctx) => ({ code: 200, data: (await ask('/api/login/qrcode/unikey', { type: 3 }, ctx)).body }),
  '/login/qr/create': async ({ query }) => {
    const device = cookiesOf(query).deviceId || 'unknown'
    return { code: 200, data: { qrurl: `https://music.163.com/login?codekey=${encodeURIComponent(query.key)}&chainId=v1_${device}_pc_login_${Date.now()}` } }
  },
  '/login/qr/check': async (ctx) => {
    const { body, cookies } = await ask('/api/login/qrcode/client/login', { key: ctx.query.key, type: 3 }, ctx)
    return { ...body, cookie: cookies.join(';') }
  },
  // 只收驗證碼，不收密碼。
  '/captcha/sent': viaWeb('/api/sms/captcha/sent', (q) => ({ ctcode: q.ctcode || '86', secrete: 'music_middleuser_pclogin', cellphone: q.phone })),
  '/login/cellphone': async (ctx) => {
    const { phone, captcha, countrycode = '86' } = ctx.query
    if (!captcha) return { code: 400, message: 'captcha required' }
    const { body, cookies } = await ask('/api/w/login/cellphone', { type: '1', https: 'true', phone, countrycode, captcha, remember: 'true', secureCaptcha: '' }, onWeb(ctx))
    return { ...body, cookie: cookies.join(';') }
  },
  '/logout': pass('/api/logout', () => ({})),
  '/user/account': pass('/api/nuser/account/get', () => ({})),
  '/user/playlist': pass('/api/user/playlist', (q) => ({ uid: q.uid, ...page(q, 30), includeVideo: false })),
  '/playlist/detail': pass('/api/v6/playlist/detail', (q) => ({ id: q.id, n: 0, s: 0 })),
  '/playlist/track/all': async (ctx) => {
    const { body } = await ask('/api/v6/playlist/detail', { id: ctx.query.id, n: 0, s: 0 }, ctx)
    if (!body.playlist) return body
    const { limit, offset } = page(ctx.query, 500)
    const ids = body.playlist.trackIds.slice(offset, offset + limit).map((x) => x.id)
    return ids.length ? (await ask('/api/v3/song/detail', songsById(ids), ctx)).body : { code: 200, songs: [] }
  },
  '/song/detail': pass('/api/v3/song/detail', (q) => songsById(q.ids.split(','))),
  '/song/url/v1': pass('/api/song/enhance/player/url/v1', (q) => ({ ids: `[${Number(q.id)}]`, level: q.level || 'standard', encodeType: 'flac' })),
  '/lyric': pass('/api/song/lyric', (q) => ({ id: q.id, tv: -1, lv: -1, rv: -1, kv: -1, _nmclfl: 1 })),
  '/cloudsearch': pass('/api/cloudsearch/pc', (q) => ({ s: q.keywords, type: Number(q.type) || 1, ...page(q, 30), total: true })),
  '/album': pass((q) => `/api/v1/album/${Number(q.id)}`, () => ({})),
  '/artist/top/song': pass('/api/artist/top/song', (q) => ({ id: q.id })),
  '/link': openLink,
}

async function handle(request) {
  const url = new URL(request.url)
  const route = ROUTES[url.pathname.replace(/(.)\/+$/, '$1')]
  if (!route) return { status: 404, body: { code: 404, message: 'not found' } }
  const query = Object.fromEntries(url.searchParams)
  if (request.method === 'POST') Object.assign(query, Object.fromEntries(new URLSearchParams(await request.text())))
  try {
    return { status: 200, body: await route({ query, ip: request.headers.get('CF-Connecting-IP') }) }
  } catch {
    // 不寫進記錄：錯誤內容可能帶著使用者的登入資訊。
    return { status: 502, body: { code: 502, message: 'upstream failed' } }
  }
}

export default {
  async fetch(request) {
    const headers = { 'Access-Control-Allow-Origin': ALLOW_ORIGIN, 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Allow-Methods': 'GET,POST,OPTIONS', 'Cache-Control': 'no-store' }
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers })
    const { status, body } = await handle(request)
    return Response.json(body, { status, headers })
  },
}
