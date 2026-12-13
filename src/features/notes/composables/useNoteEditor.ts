// 寫隨筆：讀出舊的一篇（或開新的）、儲存、刪除。
import { onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { loadRepo, featureRoute } from '@/core/feature'
import type { NotesRepo } from '../data/repo'
import type { NoteMood } from '../types'

export function useNoteEditor() {
  const route = useRoute()
  const router = useRouter()
  const id = typeof route.query.id === 'string' ? route.query.id : undefined
  const title = ref('')
  const body = ref('')
  const whisper = ref('')
  const mood = ref<NoteMood>('rainy')
  const date = ref('')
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
  })

  async function save(): Promise<void> {
    if (!title.value.trim() && !body.value.trim()) return
    await (await repo()).save({ id, title: title.value.trim(), body: body.value, whisper: whisper.value.trim() || undefined, mood: mood.value })
    await router.replace(featureRoute('notes'))
  }
  async function remove(): Promise<void> {
    if (id) await (await repo()).remove(id)
    await router.replace(featureRoute('notes'))
  }
  return { isNew: !id, title, body, whisper, mood, date, save, remove }
}
