<script setup lang="ts">
// 提示詞：上面選預設組，下面是這一組的區塊（排順序、開關、點開編輯），最下面看組好的樣子和大概多長。
import { computed, reactive, ref } from 'vue'
import { useI18n } from '@/core/i18n'
import { featureRoute, isUsable, loadRepo, useRepoQuery } from '@/core/feature'
import { AppScreen, AsyncBlock, BottomSheet, GlassButton, GlassCard, SegmentTabs, TextField, showToast, useDraft } from '@/ui'
import BlockRow from '../components/BlockRow.vue'
import type { PromptsRepo } from '../data/repo'
import type { PromptBlock, PromptPreset } from '../types'
import { assemble, estimateTokens, move } from '../logic/blocks'

const { t } = useI18n()
const { data, loading, error, reload } = useRepoQuery('prompts', (r: PromptsRepo) => r.list())
const repo = (): Promise<PromptsRepo> => loadRepo<PromptsRepo>('prompts')
const active = computed({
  get: () => data.value?.activeId ?? '',
  set: async (id: string) => { await (await repo()).setActive(id); await reload() },
})
const preset = computed(() => data.value?.presets.find((p) => p.id === active.value))
const tabs = computed(() => (data.value?.presets ?? []).map((p) => ({ id: p.id, label: p.name })))
const preview = computed(() => assemble(preset.value?.blocks ?? []))
const editing = ref(false)
const form = reactive<PromptBlock>({ id: '', title: '', role: 'system', text: '', on: true })
const { dirty, mark } = useDraft(() => form)

async function update(blocks: PromptBlock[]): Promise<void> {
  if (!preset.value) return
  const next: PromptPreset = { ...preset.value, blocks }
  await (await repo()).savePreset(next)
  await reload()
}
function open(b: PromptBlock): void {
  Object.assign(form, b)
  mark()
  editing.value = true
}
async function saveBlock(): Promise<void> {
  await update((preset.value?.blocks ?? []).map((b) => (b.id === form.id ? { ...form } : b)))
  editing.value = false
  showToast(t('prompts.saved'))
}
</script>

<template>
  <AppScreen screen="prompts" feature="prompts" :title="t('prompts.title')" back-to="/">
    <AsyncBlock :loading="loading" :error="error" @retry="reload">
      <SegmentTabs v-model="active" :items="tabs" :label="t('prompts.presets')" />
      <div v-if="preset" class="list">
        <BlockRow
          v-for="(b, i) in preset.blocks" :key="b.id" :block="b" :first="i === 0" :last="i === preset.blocks.length - 1"
          @up="update(move(preset.blocks, i, -1))" @down="update(move(preset.blocks, i, 1))" @edit="open(b)"
          @toggle="(on) => update(preset!.blocks.map((x) => (x.id === b.id ? { ...x, on } : x)))"
        />
      </div>
      <GlassCard radius="card" pad="14px var(--card-inset)" class="pv">
        <div class="pv-head"><span>{{ t('prompts.preview') }}</span><span>{{ t('prompts.tokens', { n: estimateTokens(preview) }) }}</span></div>
        <pre>{{ preview }}</pre>
        <RouterLink v-if="isUsable('chat')" class="inspect" :to="featureRoute('prompts', 'preview')">{{ t('prompts.inspect') }}</RouterLink>
      </GlassCard>
    </AsyncBlock>
    <BottomSheet v-model:open="editing" :title="form.title" :dirty="dirty" @save="saveBlock">
      <div class="form">
        <TextField v-model="form.title" :label="t('prompts.fields.title')" />
        <TextField v-model="form.text" multiline :rows="6" :label="t('prompts.fields.text')" />
        <p class="hint">{{ t('prompts.varsHint') }}</p>
      </div>
      <template #actions>
        <GlassButton block @click="saveBlock">{{ t('common.save') }}</GlassButton>
      </template>
    </BottomSheet>
  </AppScreen>
</template>

<style scoped>
@layer features {
  .list { margin-top: 14px; display: flex; flex-direction: column; gap: var(--space-3); }
  .pv { margin: 16px 0 24px; }
  .inspect { display: inline-flex; align-items: center; min-height: 42px; margin-top: 12px; padding: 0 18px; border-radius: var(--radius-pill); background: var(--pill-bg); color: var(--pill-text); font-size: 14px; text-shadow: none; text-decoration: none; }
  .inspect:hover { outline: 2px solid currentColor; }
  .pv-head { display: flex; justify-content: space-between; font-size: 11.5px; letter-spacing: 1px; opacity: 0.8; margin-bottom: 8px; }
  pre { margin: 0; max-height: 180px; overflow: auto; white-space: pre-wrap; font-family: ui-monospace, 'SF Mono', Menlo, monospace; font-size: 11px; line-height: 1.6; opacity: 0.85; }
  .form { display: flex; flex-direction: column; gap: 12px; padding-bottom: 8px; }
  .hint { font-size: 11px; line-height: 1.6; opacity: 0.7; }
}
</style>
