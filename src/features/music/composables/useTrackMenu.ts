// 一首歌的「更多」和「加到收藏夾」：打開哪個抽屜、每個動作做什麼。每個畫面一份。
import { ref, shallowRef, type ShallowRef } from 'vue'
import { loadRepo } from '@/core/feature'
import { useI18n } from '@/core/i18n'
import { showToast } from '@/ui'
import type { MusicRepo } from '../data/repo'
import { songLink } from '../logic/links'
import type { Track, TrackList } from '../types'
import { touchLibrary } from './useFaves'
import { usePlayback } from './usePlayback'
import { useShare } from './useShare'

const repo = (): Promise<MusicRepo> => loadRepo<MusicRepo>('music')

/** 加到收藏夾：選一個，或新建一個。 */
function useAdding(track: ShallowRef<Track | undefined>) {
  const { t } = useI18n()
  const adding = ref(false)
  const naming = ref(false)
  const lists = shallowRef<TrackList[]>([])
  async function choose(): Promise<void> {
    lists.value = (await (await repo()).lists()).filter((l) => l.kind === 'faved' || l.kind === 'mine')
    adding.value = true
  }
  async function addTo(list: TrackList): Promise<void> {
    if (!track.value) return
    adding.value = false
    const added = await (await repo()).add(list.id, track.value)
    showToast(t(added ? 'music.menu.added' : 'music.menu.already', { name: list.name }))
    touchLibrary()
  }
  async function addToNew(name: string): Promise<void> {
    if (!track.value) return
    await (await repo()).create(name, [track.value])
    showToast(t('music.menu.added', { name }))
    touchLibrary()
  }
  return { adding, naming, lists, choose, addTo, addToNew }
}

export function useTrackMenu() {
  const { t } = useI18n()
  const pb = usePlayback()
  const { share } = useShare()
  const track = shallowRef<Track>()
  /** 從哪個自己的列表打開的，可以把歌拿掉。 */
  const listId = ref('')
  const menu = ref(false)
  const deleting = ref(false)
  const { choose, ...add } = useAdding(track)

  function open(x: Track, from = ''): void {
    track.value = x
    listId.value = from
    menu.value = true
  }
  function openAdd(x: Track | undefined): void {
    if (!x) return
    track.value = x
    menu.value = false
    void choose()
  }
  function next(): void {
    if (track.value) pb.playNext(track.value)
    menu.value = false
    showToast(t('music.menu.nextDone'))
  }
  async function take(): Promise<void> {
    menu.value = false
    if (track.value && listId.value) await (await repo()).take(listId.value, track.value.id)
    touchLibrary()
  }
  async function deleteFile(): Promise<void> {
    if (!track.value) return
    pb.drop(track.value.id)
    await (await repo()).removeFile(track.value.id)
    touchLibrary()
  }
  function send(): void {
    const x = track.value
    menu.value = false
    if (x) void share([x.title, x.artist].filter(Boolean).join(' - '), songLink(x.id))
  }
  return { track, listId, menu, deleting, ...add, open, openAdd, next, take, deleteFile, send }
}
export type TrackMenu = ReturnType<typeof useTrackMenu>
