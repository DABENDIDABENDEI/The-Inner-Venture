// 網易雲回來的原始資料 → 這裡用的形狀。公開音源讀歌單時也是這種格式。
import type { Track, TrackList } from '../types'
import { seedOf } from './covers'
import { refOf } from './links'

export interface RawSong { id: number; name?: string; ar?: { name?: string }[]; artists?: { name?: string }[]; al?: RawAlbum; album?: RawAlbum; dt?: number; duration?: number }
export interface RawAlbum { id?: number; name?: string; picUrl?: string; size?: number; artist?: { name?: string } }
export interface RawArtist { id: number; name: string; picUrl?: string; img1v1Url?: string; musicSize?: number; albumSize?: number }
export interface RawPlaylist {
  id: number; name: string; coverImgUrl?: string; trackCount?: number; specialType?: number; subscribed?: boolean; createTime?: number
  creator?: { userId?: number; nickname?: string } | null; tracks?: RawSong[]
}

/** 網頁是 https，圖片和歌也要用 https 才讀得到。 */
export const secure = (url?: string | null): string | undefined => url?.replace(/^http:/, 'https:') || undefined
export const names = (list: { name?: string }[] = []): string => list.map((x) => x.name).filter(Boolean).join(' / ')

export function toTrack(raw: RawSong): Track {
  const album = raw.al ?? raw.album
  return {
    id: `n:${raw.id}`, title: raw.name ?? '', artist: names(raw.ar ?? raw.artists), album: album?.name || undefined,
    duration: Math.round((raw.dt ?? raw.duration ?? 0) / 1000), cover: seedOf(String(raw.id)), pic: secure(album?.picUrl),
  }
}
/** 下架或地區限制的歌沒有名字，列出來也不能播。 */
export const toTracks = (list: RawSong[] = []): Track[] => list.filter((x) => x?.id && x.name).map(toTrack)

export function toPlaylist(raw: RawPlaylist, uid?: string): TrackList {
  const ref = refOf({ type: 'pl', id: String(raw.id) })
  const own = !!uid && String(raw.creator?.userId) === uid
  return {
    id: ref, ref, kind: 'netease', role: !uid ? 'imported' : !own ? 'followed' : raw.specialType === 5 ? 'liked' : 'created',
    name: raw.name, count: raw.trackCount ?? raw.tracks?.length ?? 0, cover: seedOf(ref), pic: secure(raw.coverImgUrl), owner: raw.creator?.nickname, createdAt: raw.createTime,
  }
}
export function toAlbum(raw: RawAlbum & { id: number }): TrackList {
  const ref = refOf({ type: 'al', id: String(raw.id) })
  return { id: ref, ref, kind: 'netease', role: 'imported', name: raw.name ?? '', count: raw.size ?? 0, cover: seedOf(ref), pic: secure(raw.picUrl), owner: raw.artist?.name }
}
export function toArtist(raw: RawArtist): TrackList {
  const ref = refOf({ type: 'ar', id: String(raw.id) })
  return { id: ref, ref, kind: 'netease', role: 'imported', name: raw.name, count: raw.musicSize ?? 0, cover: seedOf(ref), pic: secure(raw.picUrl ?? raw.img1v1Url) }
}
