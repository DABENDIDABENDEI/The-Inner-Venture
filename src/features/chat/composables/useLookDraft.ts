// 裝扮頁的草稿：挑的時候只改預覽，按保存才問要套用到哪裡。
import { onMounted, onUnmounted, ref, shallowRef } from 'vue'
import { loadRepo } from '@/core/feature'
import { meFor, type Me } from '@/core/identity'
import { useDraft } from '@/ui'
import { getLook, saveLook } from '../data/looks'
import type { ChatRepo } from '../data/repo'
import { PHOTO, tidyLook, type ChatLook } from '../looks'
import { provideLookArt } from './useLookArt'
import type { ChatContact } from '../types'

export type Scope = Parameters<typeof saveLook>[1]

export function useLookDraft(id: string) {
  const look = ref<ChatLook>(tidyLook())
  const own = ref(false)
  const contact = shallowRef<ChatContact>()
  const me = shallowRef<Me>()
  const loading = ref(true)
  const error = ref<unknown>(null)
  const { dirty, mark } = useDraft(() => look.value)
  provideLookArt(() => look.value)
  /** 挑過的圖先留在記憶體，離開時才放掉。 */
  const staged: (() => void)[] = []
  onUnmounted(() => staged.forEach((release) => release()))

  async function load(): Promise<void> {
    loading.value = true
    error.value = null
    try {
      const [thread, saved] = await Promise.all([loadRepo<ChatRepo>('chat').then((r) => r.getThread(id)), getLook(id)])
      contact.value = thread?.contact
      if (contact.value) me.value = await meFor(contact.value)
      look.value = saved.look
      own.value = saved.own
      mark()
    } catch (err) { error.value = err } finally { loading.value = false }
  }
  const keep = (release: () => void): void => { staged.push(release) }
  function usePhoto(photoId: string): void { look.value = { ...look.value, backdrop: PHOTO, photoId } }
  async function save(scope: Scope): Promise<void> {
    await saveLook(id, scope, look.value)
    mark()
  }
  onMounted(load)
  return { look, own, contact, me, loading, error, dirty, load, keep, usePhoto, save }
}
