// 網易雲的連結和編號。ref 是「類型:編號」：pl 歌單、al 專輯、ar 歌手、us 使用者。
import { MusicError } from '../types'

export type RefType = 'pl' | 'al' | 'ar' | 'us'
export interface Ref { type: RefType; id: string }
const TYPES: Record<string, RefType> = { playlist: 'pl', 'discover/toplist': 'pl', album: 'al', artist: 'ar', 'user/home': 'us', user: 'us' }

export const refOf = ({ type, id }: Ref): string => `${type}:${id}`
export function readRef(ref: string): Ref | undefined {
  const [, type, id] = /^(pl|al|ar|us):(\d+)$/.exec(ref) ?? []
  return type ? { type: type as RefType, id } : undefined
}

/** 使用者貼上來的東西：完整連結、連著一段分享文字的連結、只有歌單編號。 */
export function parseLink(pasted: string): Ref {
  const text = pasted.trim()
  if (/^\d{5,}$/.test(text)) return { type: 'pl', id: text }
  const link = /https?:\/\/[^\s"'<>（）「」]+/.exec(text)?.[0] ?? ''
  if (/163cn\.tv/.test(link)) throw new MusicError('short')
  if (!/(^|\.)music\.163\.com$/.test(hostOf(link))) throw new MusicError('link')
  // 電腦版的網址在 # 後面，手機版在 /m/ 後面。
  const [, path = '', id] = /music\.163\.com\/(?:#\/)?(?:m\/)?([a-z/]+?)\/?(?:\?(?:[^#]*&)?id=(\d+)|\/(\d+))/.exec(link)?.filter((x) => x !== undefined) ?? []
  const type = TYPES[path]
  if (!type || !id) throw new MusicError('link')
  return { type, id }
}
export const shortLink = (pasted: string): string | undefined => /https?:\/\/163cn\.tv\/\w+/.exec(pasted)?.[0]

function hostOf(link: string): string {
  try { return new URL(link).hostname } catch { return '' }
}

/** 給別人看的連結。自己加的檔案沒有。 */
export const songLink = (trackId: string): string | undefined => (trackId.startsWith('n:') ? `https://music.163.com/song?id=${trackId.slice(2)}` : undefined)
export function listLink(ref = ''): string | undefined {
  const r = readRef(ref)
  return r && `https://music.163.com/${{ pl: 'playlist', al: 'album', ar: 'artist', us: 'user/home' }[r.type]}?id=${r.id}`
}
