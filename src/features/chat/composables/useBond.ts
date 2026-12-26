// 他怎麼看你們、你們的小本子。他聊天時也會自己改，所以有變動就重讀，存的時候照最新的內容改。
import { onMounted, onUnmounted, ref, shallowRef } from 'vue'
import { on } from '@/core/events'
import { loadRepo } from '@/core/feature'
import { useI18n } from '@/core/i18n'
import { newId } from '@/core/storage'
import { showToast } from '@/ui'
import type { ChatRepo } from '../data/repo'
import { nextNotes, setBond } from '../logic/bond'
import { tidy, type Chore } from '../logic/memory'
import type { Bond, ChatContact, ContactPatch, Note } from '../types'

const repo = (): Promise<ChatRepo> => loadRepo<ChatRepo>('chat')

export function useBond(id: string) {
  const { t } = useI18n()
  const bond = shallowRef<Bond>()
  const notes = shallowRef<Note[]>([])
  const busy = ref<Exclude<Chore, 'memory'>>()

  async function read(): Promise<void> {
    const c = await (await repo()).getContact(id)
    bond.value = c?.bond
    notes.value = c?.notes ?? []
  }
  async function change(run: (c: ChatContact) => ContactPatch): Promise<void> {
    try {
      await (await repo()).change(id, run)
      await read()
    } catch { showToast(t('common.error'), 'error') }
  }
  const changeNotes = (run: (list: Note[]) => Note[]): Promise<void> => change((c) => ({ notes: run(c.notes ?? []) }))

  /** 請他現在想一想，或翻聊天補小本子。 */
  async function ask(what: 'bond' | 'notes'): Promise<void> {
    if (busy.value) return
    busy.value = what
    try {
      const thread = await (await repo()).getThread(id)
      if (thread) await change(await tidy(what, thread))
      showToast(t(`chat.${what}.done`))
    } catch (err) {
      console.warn('[chat] tidy failed', what, err)
      showToast(t('chat.memory.failed'), 'error')
    } finally { busy.value = undefined }
  }

  const off = on('chat:changed', ({ chatId }) => { if (chatId === id) void read().catch(() => {}) })
  onMounted(() => read().catch(() => {}))
  onUnmounted(off)
  return {
    bond, notes, busy, ask,
    writeBond: (name: string, feeling: string) => change((c) => ({ bond: name || feeling ? setBond(c.bond, { name, feeling, at: Date.now() }) : undefined })),
    addNote: (text: string) => changeNotes((list) => nextNotes(list, text, 'me', newId)),
    toggleNote: (noteId: string) => changeNotes((list) => list.map((n) => (n.id === noteId ? { ...n, done: !n.done } : n))),
    removeNote: (noteId: string) => changeNotes((list) => list.filter((n) => n.id !== noteId)),
  }
}
