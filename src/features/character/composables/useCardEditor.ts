// 寫卡：讀出舊卡或開新卡、儲存、刪除。標籤用逗號或頓號分開。
import { onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { featureRoute, loadRepo } from '@/core/feature'
import type { CharacterRepo } from '../data/repo'

export function splitTags(s: string): string[] {
  return s.split(/[,，、\s]+/).map((x) => x.trim()).filter(Boolean).slice(0, 8)
}

export function useCardEditor() {
  const route = useRoute()
  const router = useRouter()
  const id = typeof route.query.id === 'string' ? route.query.id : undefined
  const form = reactive({ name: '', seed: Math.floor(Math.random() * 6), tagline: '', tags: '', personality: '', scenario: '', greeting: '' })
  const loaded = ref(!id)
  const repo = (): Promise<CharacterRepo> => loadRepo<CharacterRepo>('character')

  onMounted(async () => {
    if (!id) return
    const c = await (await repo()).get(id)
    if (c) Object.assign(form, { ...c, tags: c.tags.join('、') })
    loaded.value = true
  })
  async function save(): Promise<boolean> {
    if (!form.name.trim()) return false
    await (await repo()).save({ ...form, id, name: form.name.trim(), tags: splitTags(form.tags) })
    await router.replace(featureRoute('character'))
    return true
  }
  async function remove(): Promise<void> {
    if (id) await (await repo()).remove(id)
    await router.replace(featureRoute('character'))
  }
  return { isNew: !id, form, loaded, save, remove }
}
