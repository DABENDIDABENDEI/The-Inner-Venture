// 寫卡：讀出舊卡或開新卡、儲存、刪除。標籤用逗號或頓號分開。
// 頭像圖片只是表單草稿，按儲存且成功後才寫進角色卡。
import { onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { featureRoute, loadRepo } from '@/core/feature'
import { useDraft, useLeaveGuard } from '@/ui'
import type { CharacterRepo } from '../data/repo'

export function splitTags(s: string): string[] {
  return s.split(/[,，、\s]+/).map((x) => x.trim()).filter(Boolean).slice(0, 8)
}

export type SaveResult = 'ok' | 'needName' | 'failed'

export function useCardEditor() {
  const route = useRoute()
  const router = useRouter()
  const id = typeof route.query.id === 'string' ? route.query.id : undefined
  const form = reactive({
    name: '', seed: Math.floor(Math.random() * 6), avatarId: undefined as string | undefined,
    tagline: '', tags: '', personality: '', scenario: '', greeting: '',
  })
  const { dirty, mark } = useDraft(() => form)
  const { asking, discard } = useLeaveGuard(() => dirty.value)
  const loaded = ref(!id)
  const saving = ref(false)
  const loadError = ref(false)
  const repo = (): Promise<CharacterRepo> => loadRepo<CharacterRepo>('character')

  onMounted(async () => {
    if (!id) return
    try {
      const c = await (await repo()).get(id)
      if (!c) throw new Error('Missing card')
      Object.assign(form, { ...c, tags: c.tags.join('、') })
      mark()
      loaded.value = true
    } catch { loadError.value = true }
  })
  async function save(): Promise<SaveResult> {
    if (!form.name.trim()) return 'needName'
    if (saving.value) return 'ok'
    saving.value = true
    try {
      await (await repo()).save({ ...form, id, name: form.name.trim(), avatarId: form.avatarId || undefined, tags: splitTags(form.tags) })
    } catch {
      return 'failed'
    } finally {
      saving.value = false
    }
    mark()
    await router.replace(featureRoute('character'))
    return 'ok'
  }
  async function remove(): Promise<void> {
    if (id) await (await repo()).remove(id)
    mark()
    await router.replace(featureRoute('character'))
  }
  return { isNew: !id, form, loaded, saving, save, remove, loadError, asking, discard }
}
