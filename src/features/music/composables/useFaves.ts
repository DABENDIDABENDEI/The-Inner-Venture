// 收藏的歌：哪些歌的愛心是亮的。所有畫面共用一份。
import { shallowRef } from 'vue'
import { loadRepo } from '@/core/feature'
import { i18n } from '@/core/i18n'
import { showToast } from '@/ui'
import type { MusicRepo } from '../data/repo'
import type { Track } from '../types'

const FAVED = 'faved'
const ids = shallowRef<ReadonlySet<string>>(new Set())
/** 收藏或歌單的內容變了幾次；開著的列表看這個重讀。 */
export const libraryChanged = shallowRef(0)
export const touchLibrary = (): void => { libraryChanged.value += 1 }

const repo = (): Promise<MusicRepo> => loadRepo<MusicRepo>('music')
async function look(): Promise<void> { ids.value = new Set((await (await repo()).open(FAVED)).tracks.map((x) => x.id)) }

async function toggle(track: Track): Promise<void> {
  const on = !ids.value.has(track.id)
  const next = new Set(ids.value)
  if (on) next.add(track.id)
  else next.delete(track.id)
  ids.value = next
  try {
    const r = await repo()
    await (on ? r.add(FAVED, track) : r.take(FAVED, track.id))
    touchLibrary()
  } catch (err) {
    console.warn('[music] fave failed', err)
    showToast(i18n.global.t('common.error'), 'error')
    await look()
  }
}

export function useFaves() {
  void look().catch((err: unknown) => console.warn('[music] faves failed', err))
  return { isFaved: (x: Track | undefined): boolean => !!x && ids.value.has(x.id), toggleFave: (x: Track | undefined): void => { if (x) void toggle(x) } }
}
