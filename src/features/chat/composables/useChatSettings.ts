// 聊天設定：改了就存（文字停下來半秒後存）。世界書只列出來看，範圍在世界書或角色卡那邊改。
import { computed, onMounted, onUnmounted, reactive, ref, shallowRef, type ShallowRef } from 'vue'
import { useRoute } from 'vue-router'
import { on } from '@/core/events'
import { isUsable, loadRepo } from '@/core/feature'
import { listCharacters, matchesBinding, type Binding } from '@/core/identity'
import { useI18n } from '@/core/i18n'
import { chatLinks } from '@/core/links'
import { showToast, useBack } from '@/ui'
import type { ChatRepo } from '../data/repo'
import { sinceOf } from '../logic/days'
import { cancel } from '../logic/engine'
import { cuesOf } from '../logic/initiative'
import { everyOf } from '../logic/autoMemory'
import { fromText } from '../logic/memoryItems'
import { tidy } from '../logic/memory'
import type { ChatContact, ContactPatch, Member, Talk } from '../types'

export interface Option { id: string; label: string }
export interface Options { presets: Option[]; books: Book[] }
export interface Book { id: string; name: string; on: boolean; entries: { on: boolean }[]; binding: Binding }

async function presets(): Promise<Option[]> {
  if (!isUsable('prompts')) return []
  const { presets: list, names } = await (await loadRepo<{ list(): Promise<{ presets: { id: string; name: string }[]; names: Record<string, string> }> }>('prompts')).list()
  return list.map((p) => ({ id: p.id, label: names[p.id] ?? p.name }))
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
const emptyForm = () => ({ nickname: '', memory: '', memoryItems: fromText('', []), presetId: '', pinned: false, cues: cuesOf(), memoryEvery: everyOf(), links: {} as Record<string, boolean>, since: undefined as number | undefined, talk: 'free' as Talk, recall: true })
function formOf({ nickname = '', memory = '', memoryItems, memoryEvery, presetId = '', pinned = false, cues, links, since, talk = 'free', recall = true }: ChatContact): ReturnType<typeof emptyForm> {
  return { nickname, memory, memoryItems: memoryItems ?? fromText(memory, []), presetId, pinned, cues: cuesOf({ cues }), memoryEvery: everyOf({ memoryEvery }), links: { ...links }, since, talk, recall }
}
async function optionsFor(contact: ChatContact): Promise<Options> {
  const [list, books] = await Promise.all([presets(), booksFor(contact)])
  return { presets: list, books }
}

/** 清空或刪除。 */
function useWipe(id: string, before: () => void) {
  const { t } = useI18n()
  const back = useBack(() => '/app/chat/home')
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
      await back(id)
    } catch { showToast(t('common.error'), 'error') }
  }
}

/** 拉黑或解除這位角色。 */
function useBlock(id: string, contact: ShallowRef<ChatContact | undefined>) {
  const { t } = useI18n()
  return async (on: boolean): Promise<void> => {
    const { characterId } = contact.value ?? {}
    if (!characterId) return
    cancel(id)
    try {
      const r = await repo()
      await r.setBlocked(characterId, on)
      contact.value = (await r.getThread(id))?.contact
      showToast(t(on ? 'chat.block.done' : 'chat.block.freed'))
    } catch { showToast(t('common.error'), 'error') }
  }
}

/** 群聊：換成員、改暱稱和禁言、改群名。改完重讀一次，成員和群名才是新的。 */
function useGroup(id: string, contact: ShallowRef<ChatContact | undefined>, form: ReturnType<typeof emptyForm>) {
  const { t } = useI18n()
  async function edit(run: (r: ChatRepo) => Promise<unknown>): Promise<void> {
    try {
      const r = await repo()
      await run(r)
      contact.value = (await r.getThread(id))?.contact
    } catch { showToast(t('common.error'), 'error') }
  }
  return {
    seat: (ids: string[]) => edit((r) => r.seat(id, ids)),
    setMember: (who: string, patch: Pick<Member, 'nick' | 'muted'>) => edit((r) => r.setMember(id, who, patch)),
    rename: (name: string) => edit(async (r) => {
      if (name === form.nickname) return
      form.nickname = name
      await r.update(id, { nickname: name })
      if (name) await r.add(id, [{ from: 'me', text: '', event: { kind: 'rename', by: 'me', text: name } }])
    }),
  }
}

/** 開著這一頁時，背後剛好整理好記憶就換成新的，不然一存就把它蓋掉。 */
function useFreshMemory(id: string, form: ReturnType<typeof emptyForm>): void {
  onUnmounted(on('chat:changed', async ({ chatId }) => {
    const now = chatId === id ? await (await repo()).getContact(id) : undefined
    if (now?.memoryItems) form.memoryItems = now.memoryItems
  }))
}

export function useChatSettings() {
  const { t } = useI18n()
  const id = String(useRoute().query.id ?? '')
  const contact = shallowRef<ChatContact>()
  const options = shallowRef<Options>({ presets: [], books: [] })
  const form = reactive(emptyForm())
  const loading = ref(true)
  const error = ref<unknown>(null)
  const thinking = ref(false)
  const links = computed(() => chatLinks(form.links, contact.value?.members ? 'group' : 'all').filter((l) => l.kind === 'knows' || contact.value?.characterId || contact.value?.members))

  async function load(): Promise<void> {
    loading.value = true
    error.value = null
    try {
      const thread = await (await repo()).getThread(id)
      const found = thread?.contact
      contact.value = found
      if (!thread || !found) return
      Object.assign(form, formOf(found), { since: sinceOf(found, thread.messages) })
      options.value = await optionsFor(found)
    } catch (err) { error.value = err } finally { loading.value = false }
  }
  async function save(patch: ContactPatch): Promise<void> {
    Object.assign(form, patch)
    try {
      const r = await repo()
      await r.update(id, patch)
      if ('nickname' in patch || 'portraitId' in patch || 'status' in patch) contact.value = (await r.getThread(id))?.contact
    } catch { showToast(t('common.error'), 'error') }
  }

  const typing = useTyping(save)
  function type(patch: ContactPatch): void {
    Object.assign(form, patch)
    typing.type(patch)
  }
  async function remember(): Promise<string | undefined> {
    await typing.flush()
    thinking.value = true
    try {
      const thread = await (await repo()).getThread(id)
      if (thread) return (await tidy('memory', thread))(thread.contact).memory
    } catch (err) {
      console.warn('[chat] summarize failed', err)
      showToast(t('chat.memory.failed'), 'error')
    } finally { thinking.value = false }
  }
  useFreshMemory(id, form)
  onMounted(load)
  return { id, contact, options, form, links, loading, error, thinking, load, save, type, remember, ...useGroup(id, contact, form), wipe: useWipe(id, typing.drop), block: useBlock(id, contact) }
}
