// 音樂存在資料庫裡的東西。每個列表的歌各存一份（music_songs:<列表>），打開哪個才讀哪個。
import { collection } from '@/core/storage'
import type { HeardTrack, Queue, TogetherRecord, Track, TrackList } from '../types'

export const FAVED = 'faved'
export const FILES = 'files'
/** 自己加的檔案，存在哪裡就寫在編號裡。 */
export const fileOf = (x: Pick<Track, 'id'>): string | undefined => (x.id.startsWith('f:') ? x.id.slice(2) : undefined)

export const lists = collection<TrackList>('music_lists', [], () => undefined)
export const songs = (listId: string) => collection<Track>(`music_songs:${listId}`, [], fileOf)
export const heard = collection<HeardTrack>('music_heard', [], fileOf)
export const queues = collection<Queue>('music_queue', [], (q) => q.tracks.map(fileOf))
export const together = collection<TogetherRecord>('music_together', [], (r) => r.tracks.map(fileOf))

/** 換成另一份內容。 */
export const replace = <T>(rows: T[], next: T[]): void => { rows.splice(0, rows.length, ...next) }
