// 自己的音樂伺服器：網址和參數照 NeteaseCloudMusicApi，也可以用 server/music-worker.js 自己架。
// 登入資訊放在 POST 的內容裡，不放在網址，才不會留在伺服器的記錄。
import { MusicError, type LyricLine, type Quality, type Track, type TrackList } from '../../types'
import { readRef } from '../../logic/links'
import { parseLrc } from '../../logic/lrc'
import { secure, toAlbum, toArtist, toPlaylist, toTracks, type RawAlbum, type RawArtist, type RawPlaylist, type RawSong } from '../../logic/raw'
import { deviceId, deviceMark, login, settings } from '../settings'
import { askJson } from './http'
import type { MusicSource, OnlineCat, Playable } from './types'

const LEVEL: Record<Quality, string> = { standard: 'standard', high: 'exhigh', lossless: 'lossless' }
const TYPE: Record<OnlineCat, string> = { songs: '1', albums: '10', artists: '100', playlists: '1000' }
/** 一次最多拿幾首；多的分幾次。 */
const PAGE = 300
const LONGEST = 3000
const WEB = { crypto: 'weapi' }
/** 網易雲的風控：要在官方 App 驗證，或換一種登入方式。 */
const RISK = [-460, -462, -7, 460, 8800, 8810, 8821]

interface Answer { code?: number; cookie?: string }
export async function askServer<T>(path: string, query: Record<string, string> = {}, base = settings.value.server): Promise<T & Answer> {
  if (!base) throw new MusicError('setup')
  const cookie = [`deviceId=${deviceId()}`, 'os=pc', `NMTID=${deviceMark()}`, login.value?.cookie].filter(Boolean).join('; ')
  // 帶時間是因為 NeteaseCloudMusicApi 會把同一個網址的結果留兩分鐘。
  const body = await askJson<T & Answer>(`${base}${path}?timestamp=${Date.now()}`, { form: { ...query, cookie } })
  const code = body?.code ?? 200
  if (code === 301 || code === 302) throw new MusicError('login')
  if (RISK.includes(code)) throw new MusicError('risk')
  if (code === 404) throw new MusicError('gone')
  if (code === 503 && path === '/login/cellphone') throw new MusicError('captcha')
  if (code >= 500 && code < 600) throw new MusicError('server')
  return body
}

async function wholePlaylist(id: string): Promise<{ list: TrackList; tracks: Track[] }> {
  const { playlist } = await askServer<{ playlist?: RawPlaylist }>('/playlist/detail', { id })
  if (!playlist) throw new MusicError('gone')
  const tracks: Track[] = []
  for (let offset = 0; offset < Math.min(playlist.trackCount ?? 0, LONGEST); offset += PAGE) {
    const { songs } = await askServer<{ songs?: RawSong[] }>('/playlist/track/all', { id, limit: String(PAGE), offset: String(offset) })
    tracks.push(...toTracks(songs))
  }
  return { list: toPlaylist(playlist), tracks }
}
async function album(id: string): Promise<{ list: TrackList; tracks: Track[] }> {
  const { album: raw, songs } = await askServer<{ album?: RawAlbum & { id: number }; songs?: RawSong[] }>('/album', { id })
  if (!raw) throw new MusicError('gone')
  // 專輯裡的歌常常沒帶封面，用專輯的。
  const tracks = toTracks(songs).map((x) => ({ ...x, pic: x.pic ?? secure(raw.picUrl) }))
  return { list: { ...toAlbum(raw), count: tracks.length }, tracks }
}
async function artist(id: string): Promise<{ list: TrackList; tracks: Track[] }> {
  const { songs } = await askServer<{ songs?: RawSong[] }>('/artist/top/song', { id })
  const tracks = toTracks(songs)
  if (!tracks.length) throw new MusicError('gone')
  const name = songs?.flatMap((x) => x.ar ?? []).find((x) => String((x as { id?: number }).id) === id)?.name ?? tracks[0].artist
  return { list: { ...toArtist({ id: Number(id), name, picUrl: tracks[0].pic }), count: tracks.length }, tracks }
}

/** 給不出網址是要付費或沒有版權；有網址但只有一段的是試聽。 */
async function play(track: Track): Promise<Playable> {
  const ask = (way: Record<string, string>) => askServer<{ data?: { url?: string | null; freeTrialInfo?: unknown }[] }>('/song/url/v1', { id: track.id.slice(2), level: LEVEL[settings.value.quality], ...way })
  // 網頁版的管道在國外的伺服器上比較不會被擋，但只到 320k；無損先走桌面版，被擋了才換。
  const { data } = settings.value.quality === 'lossless'
    ? await ask({}).catch((err: unknown) => { if (err instanceof MusicError && err.code === 'risk') return ask(WEB); throw err })
    : await ask(WEB)
  const url = secure(data?.[0]?.url)
  if (!url) throw new MusicError('paid')
  const trial = data?.[0]?.freeTrialInfo
  return { url, trial: !!trial && trial !== 'null' }
}
async function lyric(track: Track): Promise<LyricLine[]> {
  const { lrc, tlyric } = await askServer<{ lrc?: { lyric?: string }; tlyric?: { lyric?: string } }>('/lyric', { id: track.id.slice(2) })
  return parseLrc(lrc?.lyric ?? '', tlyric?.lyric ?? '')
}

interface Found { songs?: RawSong[]; playlists?: RawPlaylist[]; albums?: (RawAlbum & { id: number })[]; artists?: RawArtist[] }
export const serverSource: MusicSource = {
  cats: ['songs', 'playlists', 'albums', 'artists'],
  async search(query, cat) {
    const { result = {} } = await askServer<{ result?: Found }>('/cloudsearch', { keywords: query, type: TYPE[cat], limit: cat === 'songs' ? '30' : '20' })
    const lists = { songs: [], playlists: (result.playlists ?? []).map((x) => toPlaylist(x)), albums: (result.albums ?? []).map(toAlbum), artists: (result.artists ?? []).map(toArtist) }[cat]
    return { tracks: toTracks(result.songs), lists }
  },
  play,
  lyric,
  async open(ref) {
    const r = readRef(ref)
    if (!r || r.type === 'us') throw new MusicError('link')
    return { pl: wholePlaylist, al: album, ar: artist }[r.type](r.id)
  },
}
