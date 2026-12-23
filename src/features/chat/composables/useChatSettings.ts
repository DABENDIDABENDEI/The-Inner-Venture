// 聊天設定：改了就存（文字停下來半秒後存）。世界書只列出來看，範圍在世界書或角色卡那邊改。
import { computed, onMounted, onUnmounted, reactive, ref, shallowRef } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { featureRoute, isUsable, loadRepo } from '@/core/feature'
import { listCharacters, matchesBinding, type Binding } from '@/core/identity'
import { useI18n } from '@/core/i18n'
import { chatLinks } from '@/core/links'
import { showToast } from '@/ui'
import type { ChatRepo } from '../data/repo'
import { cancel } from '../logic/engine'
import { summarize } from '../logic/memory'
import type { ChatContact, ContactPatch } from '../types'

export interface Option { id: string; label: string }
interface Options { personas: Option[]; presets: Option[]; books: Book[] }
export interface Book { id: string; name: string; on: boolean; entries: { on: boolean }[]; binding: Binding }

async function personas(): Promise<Option[]> {
  if (!isUsable('persona')) return []
  const { items } = await (await loadRepo<{ list(): Promise<{ items: { id: string; name: string }[] }> }>('persona')).list()
  return items.map((p) => ({ id: p.id, label: p.name }))
}
async function presets(): Promise<Option[]> {
  if (!isUsable('prompts')) return []
  const list = (await (await loadRepo<{ list(): Promise<{ presets: { id: string; name: string }[] }> }>('prompts')).list()).presets
  return list.map((p) => ({ id: p.id, label: p.name }))
}
async function booksFor(contact: ChatContact): Promise<Book[]> {
  if (!isUsable('worldbook')) return []
  const [books, cards] = await Promise.all([(await loadRepo<{ list(): Promise<Book[]> }>('worldbook')).list(), listCharacters()])
  return books.filter((b) => matchesBinding(b.binding, contact, cards))
}

/** 打字時先記著，停下來半秒再存；離開畫面時馬上存。 */
function useTyping(save: (patch: ContactPatch) => Promise<void>) {
  let timer: ReturnType<typeof setTimeout> | undefined
  let pending: ContactPatch = {}
  function drop(): ContactPatch {
    clearTimeout(timer)
    const patch = pending
    pending = {}
    return patch
  }
  async function flush(): Promise<void> {
    const patch = drop()
    if (Object.keys(patch).length) await save(patch)
  }
  function type(patch: ContactPatch): void {
    clearTimeout(timer)
    Object.assign(pending, patch)
    timer = setTimeout(flush, 500)
  }
  onUnmounted(flush)
  return { type, flush, drop }
}

const repo = (): Promise<ChatRepo> => loadRepo<ChatRepo>('chat')
const emptyForm = () => ({ nickname: '', memory: '', personaId: '', presetId: '', pinned: false, links: {} as Record<string, boolean> })
function formOf({ nickname = '', memory = '', personaId = '', presetId = '', pinned = false, links }: ChatContact): ReturnType<typeof emptyForm> {
  return { nickname, memory, personaId, presetId, pinned, links: { ...links } }
}
async function optionsFor(contact: ChatContact): Promise<Options> {
  const [a, b, books] = await Promise.all([personas(), presets(), booksFor(contact)])
  return { personas: a, presets: b, books }
}

/** 清空或刪除。 */
function useWipe(id: string, before: () => void) {
  const { t } = useI18n()
  const router = useRouter()
  return async (remove: boolean): Promise<void> => {
    cancel(id)
    try {
      const r = await repo()
      if (!remove) {
        await r.clear(id)
        showToast(t('chat.settings.cleared'))
        return
      }
      before()
      await r.remove(id)
      await router.replace(featureRoute('chat'))
    } catch { showToast(t('common.error'), 'error') }
  }
}

export function useChatSettings() {
  const { t } = useI18n()
  const id = String(useRoute().query.id ?? '')
  const contact = shallowRef<ChatContact>()
  const options = shallowRef<Options>({ personas: [], presets: [], books: [] })
  const form = reactive(emptyForm())
  const loading = ref(true)
  const error = ref<unknown>(null)
  const thinking = ref(false)
  const links = computed(() => chatLinks(form.links).filter((l) => l.kind === 'knows' || contact.value?.characterId))

  async function load(): Promise<void> {
    loading.value = true
    error.value = null
    try {
      const found = (await (await repo()).getThread(id))?.contact
      contact.value = found
      if (!found) return
      Object.assign(form, formOf(found))
      options.value = await optionsFor(found)
    } catch (err) { error.value = err } finally { loading.value = false }
  }
  async function save(patch: ContactPatch): Promise<void> {
    Object.assign(form, patch)
    try {
      const r = await repo()
      await r.update(id, patch)
      if ('nickname' in patch) contact.value = (await r.getThread(id))?.contact
    } catch { showToast(t('common.error'), 'error') }
  }

  const typing = useTyping(save)
  function type(patch: ContactPatch): void {
    Object.assign(form, patch)
    typing.type(patch)
  }
  async function remember(): Promise<void> {
    await typing.flush()
    thinking.value = true
    try {
      const thread = await (await repo()).getThread(id)
      if (thread) await save({ memory: await summarize(thread) })
      showToast(t('chat.memory.done'))
    } catch (err) {
      console.warn('[chat] summarize failed', err)
      showToast(t('chat.memory.failed'), 'error')
    } finally { thinking.value = false }
  }
  onMounted(load)
  return { id, contact, options, form, links, loading, error, thinking, load, save, type, remember, wipe: useWipe(id, typing.drop) }
}
