import type { Collection, LyricLine, MusicProfile, NowPlaying, SearchResult, Together, Track } from '../types'

export interface MusicRepo {
  search(query: string): Promise<SearchResult>
  listRecentSearches(): Promise<string[]>
  getProfile(): Promise<MusicProfile>
  listCollections(): Promise<Collection[]>
  listPlaylists(): Promise<Collection[]>
  listRecent(): Promise<Track[]>
  getCollection(id: string): Promise<{ collection: Collection; tracks: Track[] }>
  getTrack(id: string): Promise<Track | undefined>
  getNowPlaying(): Promise<NowPlaying>
  getLyrics(trackId: string): Promise<LyricLine[]>
  getTogether(): Promise<Together>
  setFaved(trackId: string, on: boolean): Promise<void>
}
