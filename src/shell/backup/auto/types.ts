// 自動備份可以放的地方。每個地方做一樣的四件事，畫面和排程不用管裡面怎麼存。
import type { ZipFile } from '../zip'

export type PlaceId = 'local' | 'folder' | 'github'
export type PlaceProblem = 'offline' | 'auth' | 'gone' | 'public' | 'readonly' | 'limit' | 'full' | 'permission' | 'branch' | 'failed'
export class PlaceError extends Error {
  constructor(readonly code: PlaceProblem, detail = '') { super(`${code} ${detail}`.trim()) }
}

export interface Saved {
  id: string
  place: PlaceId
  at: number
  size: number
  /** 哪一種裝置存的，例如 iPhone。 */
  device: string
  /** 是不是這台裝置自己存的。 */
  mine: boolean
}
export interface Place {
  /** 存一份，並清掉這台裝置太舊的。at 是整分鐘。 */
  save: (files: AsyncIterable<ZipFile>, at: number) => Promise<void>
  /** 新的在前面。 */
  list: () => Promise<Saved[]>
  open: (id: string) => Promise<Blob>
  remove: (id: string) => Promise<void>
}

/** 瀏覽器的錯誤換成看得懂的原因。 */
export function problemOf(err: unknown): PlaceProblem {
  if (err instanceof PlaceError) return err.code
  const name = err instanceof DOMException ? err.name : ''
  if (name === 'QuotaExceededError') return 'full'
  if (name === 'NotAllowedError' || name === 'SecurityError') return 'permission'
  return name === 'NotFoundError' ? 'gone' : 'failed'
}
/** 除了最新的幾份，其他的都可以清掉。 */
export const stale = <T extends { at: number }>(list: T[], keep: number): T[] => [...list].sort((a, b) => b.at - a.at).slice(keep)
export const newestFirst = <T extends { at: number }>(list: T[]): T[] => [...list].sort((a, b) => b.at - a.at)
