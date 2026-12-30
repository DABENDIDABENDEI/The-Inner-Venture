// 貼連結匯入：歌單、專輯、歌手直接存；個人主頁先列出公開的歌單讓使用者挑。
import { ref, shallowRef } from 'vue'
import { loadRepo } from '@/core/feature'
import { useI18n } from '@/core/i18n'
import { showToast } from '@/ui'
import { openShort, playlistsOf } from '../data/account'
import type { MusicRepo } from '../data/repo'
import { usesServer } from '../data/settings'
import { parseLink, refOf, shortLink } from '../logic/links'
import { MusicError, type TrackList } from '../types'
import { touchLibrary } from './useFaves'

export function useImport() {
  const { t } = useI18n()
  const busy = ref(false)
  const error = ref('')
  /** 個人主頁的公開歌單。 */
  const found = shallowRef<TrackList[]>([])
  const done = ref<ReadonlySet<string>>(new Set())

  async function work(what: () => Promise<boolean>): Promise<boolean> {
    if (busy.value) return false
    busy.value = true
    error.value = ''
    try {
      return await what()
    } catch (err) {
      if (!(err instanceof MusicError)) console.warn('[music] import failed', err)
      error.value = t(`music.error.${err instanceof MusicError ? err.code : 'data'}`)
      return false
    } finally { busy.value = false }
  }
  async function save(ref: string): Promise<boolean> {
    const repo = await loadRepo<MusicRepo>('music')
    const { name } = await repo.keep(await repo.refresh(ref))
    done.value = new Set([...done.value, ref])
    showToast(t('music.import.done', { name }))
    touchLibrary()
    return true
  }
  /** 回傳 true 表示已經存好，可以關掉。 */
  const start = (pasted: string): Promise<boolean> => work(async () => {
    const short = shortLink(pasted)
    const link = parseLink(short && usesServer.value ? await openShort(short) : pasted)
    if (link.type !== 'us') return save(refOf(link))
    if (!usesServer.value) throw new MusicError('setup')
    found.value = await playlistsOf(link.id)
    if (!found.value.length) error.value = t('music.import.noPublic')
    return false
  })
  function reset(): void {
    error.value = ''
    found.value = []
    done.value = new Set()
  }
  return { busy, error, found, done, start, pick: (x: TrackList) => work(() => save(x.id)), reset }
}
