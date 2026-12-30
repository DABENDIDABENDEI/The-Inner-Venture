// 自己加的音樂檔：先確定這台裝置放得出來，再讀歌名和歌手。
import { newId, stageImage } from '@/core/storage'
import { seedOf } from '../logic/covers'
import { fromFileName, readTags, TAG_BYTES } from '../logic/tags'
import { MusicError, type Track } from '../types'
import { FILES, songs } from './tables'

const BIGGEST = 100 * 1024 * 1024

/** 長度；放不出來的格式丟出 MusicError。 */
function lengthOf(file: Blob): Promise<number> {
  const url = URL.createObjectURL(file)
  return new Promise<number>((resolve, reject) => {
    const probe = new Audio()
    probe.preload = 'metadata'
    probe.onloadedmetadata = () => resolve(Number.isFinite(probe.duration) ? Math.round(probe.duration) : 0)
    probe.onerror = () => reject(new MusicError('format'))
    setTimeout(() => reject(new MusicError('format')), 15_000)
    probe.src = url
  }).finally(() => URL.revokeObjectURL(url))
}

export async function addFile(file: File): Promise<Track> {
  if (file.size > BIGGEST) throw new MusicError('format')
  const duration = await lengthOf(file)
  const tags = { ...fromFileName(file.name), ...withoutEmpty(readTags(new Uint8Array(await file.slice(0, TAG_BYTES).arrayBuffer()))) }
  const id = newId()
  const track: Track = { id: `f:${id}`, title: tags.title ?? file.name, artist: tags.artist ?? '', album: tags.album, lyric: tags.lyric, duration, cover: seedOf(id) }
  const release = stageImage(id, new Blob([file], { type: file.type || 'audio/mpeg' }))
  try {
    await songs(FILES).update((rows) => { rows.unshift(track) })
  } catch (err) {
    throw new MusicError(err instanceof DOMException && err.name === 'QuotaExceededError' ? 'full' : 'data', err)
  } finally { release() }
  return track
}
const withoutEmpty = <T extends object>(x: T): Partial<T> => Object.fromEntries(Object.entries(x).filter(([, v]) => v)) as Partial<T>
