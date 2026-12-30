import type { LyricLine, SearchCat, Track, TrackList } from '../../types'

export type OnlineCat = Exclude<SearchCat, 'all' | 'together'>
export interface OnlineFound { tracks: Track[]; lists: TrackList[] }
/** trial：只給一小段試聽。 */
export interface Playable { url: string; trial?: boolean }

/** 一個能搜尋和播放的地方。做不到的分類（例如公開音源搜不到專輯）不放進 cats。 */
export interface MusicSource {
  cats: OnlineCat[]
  /** aside：找歌詞時順便查的，不是使用者在搜尋。 */
  search(query: string, cat: OnlineCat, aside?: boolean): Promise<OnlineFound>
  play(track: Track): Promise<Playable>
  lyric(track: Track): Promise<LyricLine[]>
  /** ref 見 logic/links.ts。 */
  open(ref: string): Promise<{ list: TrackList; tracks: Track[] }>
}
