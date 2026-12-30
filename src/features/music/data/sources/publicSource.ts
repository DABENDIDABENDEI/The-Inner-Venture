// 公開音源：GD 音乐台（music.gdstudio.xyz）的免費 API，不用登入也不用設定。
// 條件是標示出處、不做商業使用；五分鐘最多 50 次，所以能少問就少問（封面網址自己算，不另外問）。
import { MusicError, type Track, type TrackList } from '../../types'
import { picUrl, seedOf } from '../../logic/covers'
import { readRef, refOf } from '../../logic/links'
import { parseLrc } from '../../logic/lrc'
import { secure, toPlaylist, toTracks, type RawPlaylist } from '../../logic/raw'
import { askJson } from './http'
import { makeLine, type Slot } from './line'
import type { MusicSource } from './types'

const API = 'https://music-api.gdstudio.xyz/api.php'
/** 網易雲官方給別的網站用的播放網址（標準音質），馬上就有，不用問公開音源。要付費的歌會放不出來。 */
const OUTER = 'https://music.163.com/song/media/outer/url'
const COUNT = 30
const LONGEST = 1000

export interface FoundSong { id: number | string; name?: string; artist?: string[] | string; album?: string; pic_id?: string | number }
/** 免費的服務常常忙不過來：會回 503，或要等十幾秒。所以排隊、多試幾次，問過的十分鐘內不再問。 */
const PATIENT = { tries: 4, timeout: 30_000 }
const KEEP = 10 * 60_000
const MANY = 40
const inLine = makeLine()
const known = new Map<string, { at: number; answer: Promise<unknown> }>()
function ask<T>(slot: Slot, types: string, query: Record<string, string>): Promise<T> {
  const url = `${API}?${new URLSearchParams({ types, source: 'netease', ...query })}`
  const old = known.get(url)
  if (old && Date.now() - old.at < KEEP) return old.answer as Promise<T>
  const answer = inLine(slot, (signal) => askJson<T>(url, { ...PATIENT, signal }))
  // 播放的網址會過期，由播放器自己記。
  if (types !== 'url') {
    known.set(url, { at: Date.now(), answer })
    answer.catch(() => known.delete(url))
    if (known.size > MANY) known.delete(known.keys().next().value!)
  }
  return answer
}

export const fromFound = (x: FoundSong): Track => ({
  id: `n:${x.id}`, title: x.name ?? '', artist: [x.artist ?? []].flat().join(' / '), album: x.album || undefined,
  duration: 0, cover: seedOf(String(x.id)), pic: picUrl(x.pic_id),
})

async function playlist(id: string): Promise<{ list: TrackList; tracks: Track[] }> {
  const { playlist: raw } = await ask<{ playlist?: RawPlaylist }>('list', 'playlist', { id, limit: String(LONGEST), offset: '0' })
  if (!raw) throw new MusicError('gone')
  const tracks = toTracks(raw.tracks)
  // 有的歌單只回歌曲，沒有名字。
  return { list: { ...toPlaylist({ ...raw, id: Number(id), name: raw.name ?? refOf({ type: 'pl', id }) }), count: raw.trackCount ?? tracks.length }, tracks }
}

export const publicSource: MusicSource = {
  cats: ['songs'],
  async search(query, _, aside = false) {
    const found = await ask<FoundSong[]>(aside ? 'lyric' : 'search', 'search', { name: query, count: String(COUNT), pages: '1' })
    if (!Array.isArray(found)) throw new MusicError('data')
    return { tracks: found.filter((x) => x.id && x.name).map(fromFound), lists: [] }
  },
  async play(track, again = false) {
    const id = track.id.slice(2)
    if (!again) return { url: `${OUTER}?id=${id}.mp3` }
    // 兩邊都拿不到，多半是這首歌的問題：說這首放不出來並換下一首，不要整個停下來。
    const { url } = await ask<{ url?: string }>('url', 'url', { id, br: '320' }).catch((err: unknown) => {
      throw err instanceof MusicError && err.code === 'server' ? new MusicError('gone', err) : err
    })
    if (!url) throw new MusicError('paid')
    return { url: secure(url)! }
  },
  async lyric(track) {
    const { lyric, tlyric } = await ask<{ lyric?: string; tlyric?: string }>('lyric', 'lyric', { id: track.id.slice(2) })
    return parseLrc(lyric ?? '', tlyric ?? '')
  },
  async open(ref) {
    const r = readRef(ref)
    if (r?.type !== 'pl') throw new MusicError(r ? 'setup' : 'link')
    return playlist(r.id)
  },
}
