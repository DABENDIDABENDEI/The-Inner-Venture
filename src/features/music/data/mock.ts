import { companionFor, meFor, SAMPLE_CHARACTER } from '@/core/identity'
import type { MusicRepo } from './repo'
import { COLLECTIONS, LYRICS, PLAYLISTS, TRACKS } from './mockFixtures'

const copy = <T extends object>(list: T[]): T[] => list.map((x) => ({ ...x }))

const repo: MusicRepo = {
  async search(query) {
    const q = query.trim()
    const tracks = q ? TRACKS.filter((x) => x.title.includes(q) || x.artist.includes(q)) : []
    const hit = tracks.find((x) => x.artist === '雾岛') ?? (q && '雾岛'.includes(q) ? TRACKS[1] : undefined)
    return {
      artist: hit ? { name: '雾岛', songs: 128, albums: 9, faved: 6, cover: 1 } : undefined,
      tracks: copy(tracks),
      related: q ? [`深夜${q}歌单`] : [],
    }
  },
  async listRecentSearches() { return ['水底', '雾岛', '小猫歌', '下雨天'] },
  async getProfile() {
    return { name: '波斯小猫猫', favCount: 86, togetherMinutes: 520, clock: '04:44', motto: 'in despair, in dreams', cover: 7 }
  },
  async listCollections() { return copy(COLLECTIONS) },
  async listPlaylists() { return copy(PLAYLISTS) },
  async listRecent() { return copy(TRACKS.slice(0, 6)).reverse() },
  async getCollection(id) {
    const collection = COLLECTIONS.find((c) => c.id === id) ?? COLLECTIONS[0]
    return { collection: { ...collection }, tracks: copy(TRACKS.filter((x) => x.faved)) }
  },
  async getTrack(id) {
    const x = TRACKS.find((tr) => tr.id === id)
    return x && { ...x }
  },
  async getNowPlaying() {
    return {
      trackId: 't1', position: 84, collectionId: 'c1', collectionName: '常听', queue: TRACKS.filter((x) => x.faved).map((x) => x.id),
      playlistTitle: 'midnight playlist', playlistName: '深夜歌单', quote: 'the fish swam through my sleep,\nand the light kept falling.',
    }
  },
  async getLyrics() { return LYRICS.map((l) => ({ ...l })) },
  async getTogether() {
    const partner = await companionFor('music')
    const known = partner?.id === SAMPLE_CHARACTER
    return { partner, me: await meFor({ characterId: partner?.id }), minutes: known ? 520 : 0, sessionSeconds: known ? 204 : 0 }
  },
  async setFaved(trackId, on) {
    const x = TRACKS.find((tr) => tr.id === trackId)
    if (x) x.faved = on
  },
}

export default repo
