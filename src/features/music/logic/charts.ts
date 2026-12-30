// 網易雲官方排行榜的歌單編號，和從搜尋結果裡挑出來的歌手。
import type { Track, TrackList } from '../types'
import { seedOf } from './covers'

export const CHARTS = [
  { id: 'pl:3778678', name: 'hot' }, { id: 'pl:19723756', name: 'rise' }, { id: 'pl:3779629', name: 'new' }, { id: 'pl:2884035', name: 'original' },
] as const

const FEW = 4
/** exact：搜尋的就是這位歌手；others：可以接著搜的歌手。 */
export function relatedArtists(tracks: Track[], query: string): { exact?: TrackList; others: string[] } {
  const q = query.trim().toLowerCase()
  const times = new Map<string, number>()
  for (const name of tracks.flatMap((x) => x.artist.split(' / '))) if (name) times.set(name, (times.get(name) ?? 0) + 1)
  const names = [...times].sort((a, b) => b[1] - a[1]).map(([name]) => name)
  const exact = names.find((x) => x.toLowerCase() === q)
  const pic = tracks.find((x) => exact && x.artist.split(' / ').includes(exact))?.pic
  return {
    exact: exact ? { id: `name:${exact}`, kind: 'netease', name: exact, count: times.get(exact) ?? 0, cover: seedOf(exact), pic } : undefined,
    others: names.filter((x) => x !== exact).slice(0, FEW),
  }
}
