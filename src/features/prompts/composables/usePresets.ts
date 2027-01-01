// 提示詞頁的狀態：選哪一組、改區塊、另存、改名、刪除。每個動作都直接存起來。
import { computed, reactive, ref } from 'vue'
import { loadRepo, useRepoQuery } from '@/core/feature'
import { useI18n } from '@/core/i18n'
import { newId } from '@/core/storage'
import { showToast, useDraft } from '@/ui'
import { builtin, fingerprint } from '../data/builtin'
import type { PromptsRepo } from '../data/repo'
import { blockName, presetName } from '../logic/names'
import type { PromptBlock, PromptPreset } from '../types'

export function usePresets() {
  const { t } = useI18n()
  const { data, loading, error, reload } = useRepoQuery('prompts', (r: PromptsRepo) => r.list())
  const preset = computed(() => data.value?.presets.find((p) => p.id === data.value?.activeId))
  async function act(run: (repo: PromptsRepo) => Promise<unknown>): Promise<void> {
    try {
      await run(await loadRepo<PromptsRepo>('prompts'))
      if (data.value) data.value = await (await loadRepo<PromptsRepo>('prompts')).list()
    } catch { showToast(t('common.error'), 'error') }
  }
  const active = computed({ get: () => data.value?.activeId ?? '', set: (id: string) => { void act((r) => r.setActive(id)) } })
  const savePreset = (patch: Partial<PromptPreset>): Promise<void> => act(async (r) => { if (preset.value) await r.savePreset({ ...preset.value, ...patch }) })
  const update = (blocks: PromptBlock[]): Promise<void> => savePreset({ blocks })

  async function copy(): Promise<void> {
    const from = preset.value
    if (from) await act(async (r) => r.setActive(await r.copyPreset(from.id, t('prompts.copyName', { name: presetName(from.name) }))))
  }
  /** 內建的那兩組改過了，才需要「恢復默認」。 */
  const restorable = computed(() => {
    const fresh = preset.value && builtin(preset.value.id)
    return !!fresh && fingerprint(fresh.blocks) !== fingerprint(preset.value!.blocks)
  })
  async function restore(): Promise<void> {
    await act((r) => r.restore(active.value))
    showToast(t('prompts.restored'))
  }
  const remove = (): Promise<void> => act((r) => r.removePreset(active.value))
  return { data, loading, error, reload, preset, active, update, savePreset, copy, remove, restorable, restore }
}

export function useBlockForm(blocks: () => PromptBlock[], update: (b: PromptBlock[]) => Promise<void>) {
  const { t } = useI18n()
  const editing = ref(false)
  const form = reactive<PromptBlock>({ id: '', title: '', role: 'system', text: '', on: true })
  const { dirty, mark } = useDraft(() => form)
  function open(b?: PromptBlock): void {
    Object.assign(form, b ? { ...b, title: blockName(b.title) } : { id: '', title: '', role: 'system', text: '', on: true })
    mark()
    editing.value = true
  }
  async function save(): Promise<void> {
    const old = blocks().find((b) => b.id === form.id)?.title ?? ''
    const title = form.title.trim() || t('prompts.newBlock')
    // 沒改名稱就存原本的，換語言才會跟著變。
    const block = { ...form, title: title === blockName(old) ? old : title }
    await update(form.id ? blocks().map((b) => (b.id === form.id ? block : b)) : [...blocks(), { ...block, id: newId() }])
    editing.value = false
    showToast(t('prompts.saved'))
  }
  async function remove(): Promise<void> {
    await update(blocks().filter((b) => b.id !== form.id))
    editing.value = false
  }
  return { editing, form, dirty, open, save, remove }
}
