import type { LyricLine, SearchCat, Track, TrackList } from '../../types'

export type OnlineCat = Exclude<SearchCat, 'all' | 'together'>
export interface OnlineFound { tracks: Track[]; lists: TrackList[] }
/** trial：只給一小段試聽。 */
export interface Playable { url: string; trial?: boolean }

/** 一個能搜尋和播放的地方。做不到的分類（例如公開音源搜不到專輯）不放進 cats。 */
export interface MusicSource {
  cats: OnlineCat[]
  search(query: string, cat: OnlineCat): Promise<OnlineFound>
  play(track: Track): Promise<Playable>
  lyric(track: Track): Promise<LyricLine[]>
  /** ref 見 logic/links.ts。 */
  open(ref: string): Promise<{ list: TrackList; tracks: Track[] }>
}
