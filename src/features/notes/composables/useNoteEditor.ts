// 寫隨筆：讀出舊的一篇（或開新的）、儲存、刪除。
import { onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { loadRepo } from '@/core/feature'
import { useI18n } from '@/core/i18n'
import { showToast, useBack, useDraft, useLeaveGuard } from '@/ui'
import type { NotesRepo } from '../data/repo'
import type { NoteMood } from '../types'

export function useNoteEditor() {
  const { t } = useI18n()
  const route = useRoute()
  const back = useBack(() => '/app/notes/home')
  const id = typeof route.query.id === 'string' ? route.query.id : undefined
  const title = ref('')
  const body = ref('')
  const whisper = ref('')
  const mood = ref<NoteMood>('rainy')
  const date = ref('')
  const { dirty, mark } = useDraft(() => [title.value, body.value, whisper.value, mood.value])
  const { asking, discard } = useLeaveGuard(() => dirty.value)
  const repo = (): Promise<NotesRepo> => loadRepo<NotesRepo>('notes')

  onMounted(async () => {
    if (!id) return
    const n = await (await repo()).get(id)
    if (!n) return
    title.value = n.title
    body.value = n.body
    whisper.value = n.whisper ?? ''
    mood.value = n.mood
    date.value = n.date
    mark()
  })

  async function save(): Promise<void> {
    if (!title.value.trim() && !body.value.trim()) return showToast(t('notes.needText'))
    try {
      await (await repo()).save({ id, title: title.value.trim(), body: body.value, whisper: whisper.value.trim() || undefined, mood: mood.value })
    } catch { return showToast(t('notes.saveFailed'), 'error') }
    mark()
    await back()
  }
  async function remove(): Promise<void> {
    try {
      if (id) await (await repo()).remove(id)
    } catch { return showToast(t('common.error'), 'error') }
    mark()
    await back(id ?? '')
  }
  return { isNew: !id, title, body, whisper, mood, date, save, remove, asking, discard }
}
