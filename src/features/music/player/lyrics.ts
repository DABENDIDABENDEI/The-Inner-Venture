// 拿歌詞。自己加的檔案先看裡面有沒有，沒有就用歌名去找。
import { source } from '../data/sources'
import { fileOf } from '../data/tables'
import { parseLrc } from '../logic/lrc'
import type { LyricLine, Track } from '../types'
import { lyrics, lyricState, track } from './state'

const known = new Map<string, LyricLine[]>()

async function find(x: Track): Promise<LyricLine[]> {
  if (!fileOf(x)) return source().lyric(x)
  const own = parseLrc(x.lyric ?? '')
  if (own.length || !x.artist) return own
  const { tracks } = await source().search(`${x.title} ${x.artist}`, 'songs', true)
  const same = tracks.find((r) => r.title.toLowerCase() === x.title.toLowerCase())
  return same ? source().lyric(same) : []
}

export async function loadLyrics(): Promise<void> {
  const x = track.value
  lyrics.value = (x && known.get(x.id)) ?? []
  lyricState.value = lyrics.value.length ? 'ready' : 'none'
  if (!x || known.has(x.id)) return
  lyricState.value = 'loading'
  const got = await find(x).catch(() => undefined)
  if (got) known.set(x.id, got)
  if (track.value?.id !== x.id) return
  lyrics.value = got ?? []
  lyricState.value = got?.length ? 'ready' : 'none'
}
