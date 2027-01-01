<script setup lang="ts">
// 提示詞：上面選預設組，下面是這一組的區塊（排順序、開關、點開編輯、新增），最下面看組好的樣子和大概多長。
import { computed, ref } from 'vue'
import { useI18n } from '@/core/i18n'
import { RouterLink } from 'vue-router'
import { featureRoute, isUsable } from '@/core/feature'
import { AppScreen, AsyncBlock, GlassButton, GlassCard, Icon, ListRow, ModalDialog, SegmentTabs, TextField } from '@/ui'
import BlockRow from '../components/BlockRow.vue'
import BlockSheet from '../components/BlockSheet.vue'
import { useBlockForm, usePresets } from '../composables/usePresets'
import { assemble, estimateTokens, move } from '../logic/blocks'
import { presetName } from '../logic/names'

const { t } = useI18n()
const { data, loading, error, reload, preset, active, update, savePreset, copy, remove, restorable, restore } = usePresets()
const { editing, form, dirty, open, save: saveBlock, remove: removeBlock } = useBlockForm(() => preset.value?.blocks ?? [], update)
const tabs = computed(() => (data.value?.presets ?? []).map((p) => ({ id: p.id, label: presetName(p.name) })))
const preview = computed(() => assemble(preset.value?.blocks ?? []))
const removing = ref(false)
const restoring = ref(false)
const renaming = ref(false)
const name = ref('')
function rename(): void {
  name.value = presetName(preset.value?.name)
  renaming.value = true
}
function saveName(): void {
  const now = name.value.trim()
  if (now && now !== presetName(preset.value?.name)) void savePreset({ name: now })
}
</script>

<template>
  <AppScreen screen="prompts" feature="prompts" :title="t('prompts.title')" back-to="/">
    <template #end>
      <GlassButton variant="round" :aria-label="t('prompts.newBlock')" @click="open()"><Icon name="plus" /></GlassButton>
    </template>
    <AsyncBlock :loading="loading" :error="error" @retry="reload">
      <ListRow :as="RouterLink" class="texts" :to="featureRoute('prompts', 'texts')" :title="t('prompts.texts.title')" :subtitle="t('prompts.texts.sub')">
        <template #lead><Icon name="edit" :size="22" /></template>
        <template #trail><Icon name="forward" :size="18" /></template>
      </ListRow>
      <SegmentTabs v-model="active" :items="tabs" :label="t('prompts.presets')" />
      <div class="tools">
        <GlassButton variant="ghost" size="sm" @click="copy">{{ t('prompts.copy') }}</GlassButton>
        <GlassButton variant="ghost" size="sm" @click="rename">{{ t('prompts.rename') }}</GlassButton>
        <GlassButton v-if="restorable" variant="ghost" size="sm" @click="restoring = true">{{ t('prompts.restore') }}</GlassButton>
        <GlassButton v-if="tabs.length > 1" variant="ghost" size="sm" @click="removing = true">{{ t('prompts.removePreset') }}</GlassButton>
      </div>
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
    <BlockSheet v-model:open="editing" :form="form" :dirty="dirty" :is-new="!form.id" @save="saveBlock" @remove="removeBlock" />
    <ModalDialog v-model:open="removing" :title="t('prompts.removeConfirm', { name: presetName(preset?.name) })" :message="t('prompts.removeHint')" danger @confirm="remove" />
    <ModalDialog v-model:open="restoring" :title="t('prompts.restoreConfirm', { name: presetName(preset?.name) })" :message="t('prompts.restoreHint')" @confirm="restore" />
    <ModalDialog v-model:open="renaming" :title="t('prompts.rename')" :confirm-text="t('common.save')" @confirm="saveName">
      <TextField v-model="name" :label="t('prompts.fields.title')" />
    </ModalDialog>
  </AppScreen>
</template>

<style scoped>
@layer features {
  .texts { margin-bottom: 14px; color: inherit; text-decoration: none; }
  .tools { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 8px; }
  .list { margin-top: 14px; display: flex; flex-direction: column; gap: var(--space-3); }
  .pv { margin: 16px 0 24px; }
  .inspect { display: inline-flex; align-items: center; min-height: 42px; margin-top: 12px; padding: 0 18px; border-radius: var(--radius-pill); background: var(--pill-bg); color: var(--pill-text); font-size: 14px; text-shadow: none; text-decoration: none; }
  .inspect:hover { outline: 2px solid currentColor; }
  .pv-head { display: flex; justify-content: space-between; font-size: 11.5px; letter-spacing: 1px; opacity: 0.8; margin-bottom: 8px; }
  pre { margin: 0; max-height: 180px; overflow: auto; white-space: pre-wrap; font-family: ui-monospace, 'SF Mono', Menlo, monospace; font-size: 11px; line-height: 1.6; opacity: 0.85; }
}
</style>
