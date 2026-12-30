// 登入網易雲、讀帳號的歌單。帳號密碼從頭到尾不會經過這裡：只有掃碼、簡訊驗證碼，或貼上使用者自己從官方網頁拿到的 Cookie。
import { MusicError, type Login, type TrackList } from '../types'
import { secure, toPlaylist, type RawPlaylist } from '../logic/raw'
import { login } from './settings'
import { askServer } from './sources'

/** 只留認得帳號的那兩項，和瀏覽器的裝置標識。 */
export function keepLogin(cookie: string): string {
  const find = (name: string): string | undefined => new RegExp(`(?:^|[;\\s])${name}=([^;\\s]+)`).exec(cookie)?.[1]
  const kept = ['MUSIC_U', '__csrf', 'NMTID'].map((name) => [name, find(name)]).filter(([, value]) => value)
  return find('MUSIC_U') ? kept.map((x) => x.join('=')).join('; ') : ''
}

export async function startQr(): Promise<{ key: string; url: string }> {
  const { data: made } = await askServer<{ data?: { unikey?: string; code?: number } }>('/login/qr/key')
  // 被要求驗證時沒有 unikey，只有代號。
  if (!made?.unikey) throw new MusicError((made?.code ?? 200) === 200 ? 'data' : 'risk')
  const { data } = await askServer<{ data?: { qrurl?: string } }>('/login/qr/create', { key: made.unikey })
  return { key: made.unikey, url: data?.qrurl ?? `https://music.163.com/login?codekey=${made.unikey}` }
}

export type QrState = 'waiting' | 'scanned' | 'expired' | 'done'
/** 800 過期、801 等掃描、802 已掃描等確認、803 成功。 */
export async function checkQr(key: string): Promise<QrState> {
  const { code, cookie = '' } = await askServer<{ message?: string }>('/login/qr/check', { key })
  if (code === 800) return 'expired'
  if (code === 802) return 'scanned'
  if (code !== 803) return 'waiting'
  await signIn(cookie, 'qr')
  return 'done'
}

/** 寄驗證碼到手機。 */
export async function sendCode(phone: string, area: string): Promise<void> {
  const { code } = await askServer('/captcha/sent', { phone, ctcode: area })
  if (code !== undefined && code !== 200) throw new MusicError('limit')
}
export async function signInByPhone(phone: string, area: string, captcha: string): Promise<void> {
  const { code, cookie = '' } = await askServer('/login/cellphone', { phone, countrycode: area, captcha })
  if (code !== 200 || !cookie) throw new MusicError('captcha')
  await signIn(cookie, 'phone')
}

interface Account { account?: { id?: number } | null; profile?: { userId?: number; nickname?: string; avatarUrl?: string } | null }
/** 先問一次「這是誰」，問得到才算登入成功。 */
export async function signIn(pasted: string, by: Login['by']): Promise<void> {
  const cookie = keepLogin(pasted) || (/^[\w%.-]{40,}$/.test(pasted.trim()) ? `MUSIC_U=${pasted.trim()}` : '')
  if (!cookie) throw new MusicError('cookie')
  const before = login.value
  login.value = { cookie, uid: '', name: '', by }
  try {
    const { account, profile } = await askServer<Account>('/user/account')
    const uid = profile?.userId ?? account?.id
    if (!uid) throw new MusicError('login')
    login.value = { cookie, uid: String(uid), name: profile?.nickname ?? '', pic: secure(profile?.avatarUrl), by }
  } catch (err) {
    login.value = before
    throw err
  }
}

/** 掃碼和驗證碼拿到的登入是專門給這裡用的，一起註銷；貼上來的 Cookie 是瀏覽器那邊的登入，不動它。 */
export async function signOut(): Promise<void> {
  if (login.value && login.value.by !== 'cookie') await askServer('/logout').catch(() => undefined)
  login.value = null
}

const PAGE = 100
/** 某個人的歌單：喜歡的音樂、自己建的、收藏的。沒登入時只看得到公開的。 */
export async function playlistsOf(uid: string): Promise<TrackList[]> {
  const out: TrackList[] = []
  for (let offset = 0; offset < 1000; offset += PAGE) {
    const { playlist = [], more } = await askServer<{ playlist?: RawPlaylist[]; more?: boolean }>('/user/playlist', { uid, limit: String(PAGE), offset: String(offset) })
    out.push(...playlist.map((x) => toPlaylist(x, uid)))
    if (!more || !playlist.length) break
  }
  return out
}

/** 分享用的短網址要伺服器幫忙打開（只有 server/music-worker.js 有這一項）。 */
export async function openShort(url: string): Promise<string> {
  const { url: full } = await askServer<{ url?: string }>('/link', { url }).catch(() => ({ url: undefined }))
  if (!full) throw new MusicError('short')
  return full
}
