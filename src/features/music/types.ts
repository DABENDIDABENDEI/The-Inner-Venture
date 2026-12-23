import type { CharacterSummary, Me } from '@/core/identity'

// 音樂功能的資料形狀。cover 是封面漸層的編號（見 logic/covers.ts）。
export type TrackTag = 'original' | 'live' | 'backing'

export interface Track {
  id: string
  title: string
  artist: string
  album?: string
  note?: string
  tag?: TrackTag
  duration: number
  cover: number
  faved: boolean
}

export interface Artist { name: string; songs: number; albums: number; faved: number; cover: number }

export interface SearchResult { artist?: Artist; tracks: Track[]; related: string[] }

export interface Collection { id: string; name: string; note: string; count: number; cover: number; whisper?: string; minutes?: number; created?: string }

export interface MusicProfile { name: string; favCount: number; togetherMinutes: number; clock: string; motto: string; cover: number }

export interface LyricLine { at: number; text: string }

export interface NowPlaying {
  trackId: string
  position: number
  collectionId: string
  collectionName: string
  queue: string[]
  playlistTitle: string
  playlistName: string
  quote: string
}

export interface Together { partner?: CharacterSummary; me?: Me; minutes: number; sessionSeconds: number }

export type SearchCat = 'all' | 'songs' | 'playlists' | 'albums' | 'artists' | 'together'

export type LibTab = 'favs' | 'playlists' | 'recent'
