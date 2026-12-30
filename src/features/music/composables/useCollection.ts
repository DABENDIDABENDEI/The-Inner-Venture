// 一個列表的畫面狀態：讀歌、在背後更新、改名、刪除、加檔案。
import { computed, onMounted, ref, shallowRef, watch, type Ref } from 'vue'
import { loadRepo } from '@/core/feature'
import { useI18n } from '@/core/i18n'
import { showToast } from '@/ui'
import type { MusicRepo } from '../data/repo'
import { listLink } from '../logic/links'
import { MusicError, type OpenList, type Track } from '../types'
import { libraryChanged, touchLibrary } from './useFaves'
import { useShare } from './useShare'

const repo = (): Promise<MusicRepo> => loadRepo<MusicRepo>('music')
/** 存著的歌單超過這麼久沒讀，打開時順便在背後更新。 */
const STALE = 60 * 60_000

function useAdding(reasonOf: (err: unknown) => string) {
  const { t } = useI18n()
  const adding = ref<{ n: number; all: number }>()
  async function addFiles(files: File[]): Promise<void> {
    if (adding.value || !files.length) return
    const failed: unknown[] = []
    for (const [i, file] of files.entries()) {
      adding.value = { n: i + 1, all: files.length }
      await (await repo()).addFile(file).catch((err: unknown) => failed.push(err))
    }
    adding.value = undefined
    touchLibrary()
    if (failed.length) showToast(t('music.collection.notAdded', { n: failed.length, reason: reasonOf(failed[0]) }), 'error')
    else showToast(t('music.collection.added', { n: files.length }))
  }
  return { adding, addFiles }
}

export function useCollection(id: Ref<string>, gone: () => void) {
  const { t } = useI18n()
  const { copy } = useShare()
  const data = shallowRef<OpenList>()
  const error = ref<unknown>(null)
  const updating = ref(false)
  const reasonOf = (err: unknown): string => t(`music.error.${err instanceof MusicError ? err.code : 'data'}`)
  let latest = 0

  async function update(quiet = false): Promise<void> {
    if (updating.value) return
    updating.value = true
    try {
      data.value = await (await repo()).refresh(id.value)
      if (!quiet) showToast(t('music.collection.updated'))
    } catch (err) {
      if (!quiet) showToast(reasonOf(err), 'error')
    } finally { updating.value = false }
  }
  async function load(quiet = false): Promise<void> {
    const mine = ++latest
    if (!quiet) error.value = null
    try {
      const found = await (await repo()).open(id.value)
      if (mine !== latest) return
      data.value = found
      if (found.saved && found.list.kind === 'netease' && Date.now() - (found.list.syncedAt ?? 0) > STALE) void update(true)
    } catch (err) {
      if (mine === latest && !quiet) error.value = err
    }
  }
  onMounted(() => load())
  watch(libraryChanged, () => load(true))

  async function keep(): Promise<void> {
    if (!data.value) return
    await (await repo()).keep(data.value)
    showToast(t('music.collection.kept'))
    touchLibrary()
  }
  async function rename(name: string): Promise<void> {
    await (await repo()).rename(id.value, name)
    touchLibrary()
  }
  async function remove(): Promise<void> {
    await (await repo()).remove(id.value)
    gone()
  }
  const link = computed(() => listLink(data.value?.list.ref))
  const seconds = computed(() => (data.value?.tracks ?? []).reduce((n: number, x: Track) => n + x.duration, 0))
  return { data, error, updating, load, update, keep, rename, remove, link, seconds, copyLink: () => copy(link.value ?? '', 'music.collection.copied'), ...useAdding(reasonOf) }
}
