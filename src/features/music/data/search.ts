// 搜尋：線上的歌（有自己的伺服器時還有歌單、專輯、歌手），加上存在這台裝置裡的歌單和一起聽過的歌。
import type { SearchCat, SearchResult, Track, TrackList } from '../types'
import { source, type OnlineCat } from './sources'
import { FILES, songs, together } from './tables'

const EMPTY: SearchResult = { tracks: [], playlists: [], albums: [], artists: [], together: [] }
/** 「綜合」頁每一類先看幾個。 */
const FEW = 3

const has = (query: string, ...texts: (string | undefined)[]): boolean => texts.some((x) => x?.toLowerCase().includes(query.toLowerCase()))
const matching = (list: Track[], q: string): Track[] => list.filter((x) => has(q, x.title, x.artist, x.album))
function unique<T extends { id: string }>(rows: T[]): T[] {
  const seen = new Set<string>()
  return rows.filter((x) => !seen.has(x.id) && !!seen.add(x.id))
}

export async function search(query: string, cat: SearchCat, listsNow: () => Promise<TrackList[]>): Promise<SearchResult> {
  const q = query.trim()
  if (!q) return EMPTY
  if (cat === 'together') return { ...EMPTY, together: unique(matching((await together.list()).flatMap((x) => x.tracks), q)) }
  const online = source()
  const ask = (c: OnlineCat): boolean => online.cats.includes(c) && (cat === 'all' || cat === c)
  const wanted = online.cats.filter(ask)
  const files = cat === 'all' || cat === 'songs' ? matching(await songs(FILES).list(), q) : []
  const mine = cat === 'all' || cat === 'playlists' ? (await listsNow()).filter((x) => x.kind !== 'faved' && x.kind !== 'files' && has(q, x.name)) : []
  // 歌找不到就是出錯；其他分類在「綜合」頁只是附帶的，失敗就不顯示。
  const found = await Promise.all(wanted.map((c) => online.search(q, c).catch((err: unknown) => {
    if (c === 'songs' || cat !== 'all') throw err
    return { tracks: [], lists: [] }
  })))
  const lists = (c: OnlineCat): TrackList[] => found[wanted.indexOf(c)]?.lists ?? []
  const few = <T>(rows: T[]): T[] => (cat === 'all' ? rows.slice(0, FEW) : rows)
  return {
    tracks: unique([...files, ...(found[wanted.indexOf('songs')]?.tracks ?? [])]),
    playlists: few(unique([...mine, ...lists('playlists')])), albums: few(lists('albums')), artists: cat === 'all' ? lists('artists').slice(0, 1) : lists('artists'), together: [],
  }
}
