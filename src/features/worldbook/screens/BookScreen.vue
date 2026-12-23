<script setup lang="ts">
// 一本世界書：條目列表（關鍵字、內容前兩行、開關），點一下編輯，頂欄新增。
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from '@/core/i18n'
import { entrySettings } from '@/core/prompt'
import { featureRoute, isUsable, loadRepo, useRepoQuery } from '@/core/feature'
import { AppScreen, AsyncBlock, EmptyState, GlassButton, GlassCard, Icon, ToggleSwitch, showToast } from '@/ui'
import EntrySheet from '../components/EntrySheet.vue'
import type { WorldbookRepo } from '../data/repo'
import type { WorldEntry } from '../types'

const { t } = useI18n()
const route = useRoute()
const id = String(route.query.id ?? 'b1')
const { data, loading, error, reload } = useRepoQuery('worldbook', (r: WorldbookRepo) => r.get(id))
const editing = ref(false)
const writing = ref(false)
const current = ref<WorldEntry>()
const repo = (): Promise<WorldbookRepo> => loadRepo<WorldbookRepo>('worldbook')
const title = computed(() => data.value?.name ?? t('worldbook.title'))

function placement(e: WorldEntry) {
  const { position, depth } = entrySettings(e)
  const label = t('worldbook.positions.' + position)
  return position === 'depth' ? label + ' ' + depth : label
}

function open(e?: WorldEntry): void {
  current.value = e
  editing.value = true
}
async function commit(action: (r: WorldbookRepo) => Promise<unknown>): Promise<void> {
  if (writing.value) return
  writing.value = true
  try {
    await action(await repo())
    editing.value = false
    await reload()
  } catch { showToast(t('common.error'), 'error') }
  finally { writing.value = false }
}
function save(e: Omit<WorldEntry, 'id'> & { id?: string }) {
  return commit((r) => r.saveEntry(id, e))
}
function remove(entryId: string) {
  return commit((r) => r.removeEntry(id, entryId))
}
function toggle(e: WorldEntry, on: boolean) {
  return save({ ...e, on })
}
</script>

<template>
  <AppScreen screen="worldbook-book" feature="worldbook" :title="title" back-to="/app/worldbook/home">
    <template #end>
      <GlassButton v-if="data" variant="round" :aria-label="t('worldbook.newEntry')" @click="open()"><Icon name="plus" /></GlassButton>
    </template>
    <AsyncBlock :loading="loading" :error="error" @retry="reload">
      <div v-if="data" class="sub">
        <p>{{ t('worldbook.count', { n: data.entries.length }) }} · {{ t('worldbook.' + data.binding.kind) }}<template v-if="data.note"> · {{ data.note }}</template></p>
        <div class="actions">
          <RouterLink v-if="isUsable('prompts') && isUsable('chat')" :to="featureRoute('prompts', 'preview', { book: id })" class="preview">{{ t('prompts.inspect') }}</RouterLink>
          <RouterLink :to="featureRoute('worldbook', 'edit', { id })" class="manage"><Icon name="gear" :size="16" />{{ t('worldbook.manage') }}</RouterLink>
        </div>
      </div>
      <EmptyState v-if="!data" :text="t('worldbook.unavailable')" />
      <EmptyState v-if="data && !data.entries.length" :text="t('worldbook.noEntries')" />
      <div v-if="data" class="list">
        <GlassCard v-for="e in data.entries" :key="e.id" radius="card" pad="16px var(--card-inset)" class="card" :data-state="e.on ? 'on' : 'off'">
          <div class="head">
            <button type="button" class="title" @click="open(e)">{{ e.title }}<span v-if="e.always" class="always">{{ t('worldbook.alwaysTag') }}</span></button>
            <ToggleSwitch :model-value="e.on" :label="t('worldbook.entryOn', { name: e.title })" @update:model-value="toggle(e, $event)" />
          </div>
          <button type="button" class="body" @click="open(e)">
            <span class="keys"><span class="position">{{ placement(e) }}</span><span v-for="k in e.keys" :key="k" class="key">{{ k }}</span></span>
            <span class="content">{{ e.content }}</span>
          </button>
        </GlassCard>
      </div>
    </AsyncBlock>
    <EntrySheet v-model:open="editing" :entry="current" @save="save" @remove="remove" />
  </AppScreen>
</template>

<style scoped>
@layer features {
  .actions { display: flex; flex-wrap: wrap; gap: 8px; }
  .sub { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; font-size: 13px; margin-bottom: 14px; }
  .actions a { flex: none; display: flex; align-items: center; gap: 6px; padding: 0 14px; min-height: 40px; border: 1px solid var(--ghost-border); border-radius: var(--radius-pill); background: var(--ghost-bg); color: inherit; text-decoration: none; }
  .actions a:hover { border-color: currentColor; }
  .list { display: flex; flex-direction: column; gap: var(--space-4); padding-bottom: var(--space-4); }
  .card { display: flex; flex-direction: column; gap: 8px; }
  .card[data-state='off'] .body, .card[data-state='off'] .title { opacity: 0.8; }
  .head { display: flex; align-items: center; justify-content: space-between; gap: var(--space-3); }
  .title { min-width: 0; display: flex; align-items: center; gap: 8px; font-size: 15px; font-weight: var(--weight-regular); color: inherit; text-align: left; }
  .always { flex: none; height: 18px; padding: 0 7px; border-radius: 9px; background: var(--accent-soft); font-size: 10px; line-height: 18px; font-weight: var(--weight-light); }
  @media (hover: hover) {
    .card:has(.body:hover, .title:hover) { border-color: var(--text); }
  }
  .body { display: flex; flex-direction: column; gap: 6px; text-align: left; color: inherit; }
  .position { align-self: center; font-size: 12px; margin-right: 6px; color: var(--text-soft); }
  .keys { display: flex; flex-wrap: wrap; gap: 4px; }
  .key { min-height: 20px; max-width: 100%; padding: 0 8px; border-radius: 6px; border: 1px solid rgb(var(--rose-soft-rgb) / 0.55); color: var(--accent); font-size: 10.5px; line-height: 18px; }
  .content { font-size: 14px; line-height: 1.7; opacity: 0.94; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
}
</style>
