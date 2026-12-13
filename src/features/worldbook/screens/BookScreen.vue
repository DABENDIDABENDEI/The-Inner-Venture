<script setup lang="ts">
// 一本世界書：條目列表（關鍵字、內容前兩行、開關），點一下編輯，右下角新增。
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from '@/core/i18n'
import { loadRepo, useRepoQuery } from '@/core/feature'
import { AppScreen, AsyncBlock, EmptyState, GlassCard, Icon, ToggleSwitch } from '@/ui'
import EntrySheet from '../components/EntrySheet.vue'
import type { WorldbookRepo } from '../data/repo'
import type { WorldEntry } from '../types'

const { t } = useI18n()
const route = useRoute()
const id = String(route.query.id ?? 'b1')
const { data, loading, error, reload } = useRepoQuery('worldbook', (r: WorldbookRepo) => r.get(id))
const editing = ref(false)
const current = ref<WorldEntry>()
const repo = (): Promise<WorldbookRepo> => loadRepo<WorldbookRepo>('worldbook')
const title = computed(() => data.value?.name ?? t('worldbook.title'))

function open(e?: WorldEntry): void {
  current.value = e
  editing.value = true
}
async function save(e: Omit<WorldEntry, 'id'> & { id?: string }): Promise<void> {
  await (await repo()).saveEntry(id, e)
  editing.value = false
  await reload()
}
async function remove(entryId: string): Promise<void> {
  await (await repo()).removeEntry(id, entryId)
  editing.value = false
  await reload()
}
async function toggle(e: WorldEntry, on: boolean): Promise<void> {
  await (await repo()).saveEntry(id, { ...e, on })
  await reload()
}
</script>

<template>
  <AppScreen screen="worldbook-book" feature="worldbook" :title="title" back-to="/app/worldbook/home">
    <AsyncBlock :loading="loading" :error="error" @retry="reload">
      <p v-if="data" class="sub">{{ t('worldbook.count', { n: data.entries.length }) }} · {{ data.note }}</p>
      <EmptyState v-if="data && !data.entries.length" :text="t('worldbook.noEntries')" />
      <div v-if="data" class="list">
        <GlassCard v-for="e in data.entries" :key="e.id" radius="card" pad="14px 16px" class="card" :data-state="e.on ? 'on' : 'off'">
          <div class="head">
            <button type="button" class="title" @click="open(e)">{{ e.title }}<span v-if="e.always" class="always">{{ t('worldbook.alwaysTag') }}</span></button>
            <ToggleSwitch :model-value="e.on" :label="t('worldbook.entryOn', { name: e.title })" @update:model-value="toggle(e, $event)" />
          </div>
          <button type="button" class="body" @click="open(e)">
            <span class="keys"><span v-for="k in e.keys" :key="k" class="key">{{ k }}</span></span>
            <span class="content">{{ e.content }}</span>
          </button>
        </GlassCard>
      </div>
    </AsyncBlock>
    <template #bottom>
      <button type="button" class="fab" :aria-label="t('worldbook.newEntry')" @click="open()"><Icon name="plus" /></button>
    </template>
    <EntrySheet v-model:open="editing" :entry="current" @save="save" @remove="remove" />
  </AppScreen>
</template>

<style scoped>
@layer features {
  .sub { font-size: 12px; opacity: 0.75; margin-bottom: 12px; }
  .list { display: flex; flex-direction: column; gap: 10px; padding-bottom: 90px; }
  .card { display: flex; flex-direction: column; gap: 8px; }
  .card[data-state='off'] .body, .card[data-state='off'] .title { opacity: 0.5; }
  .head { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
  .title { display: flex; align-items: center; gap: 8px; font-size: 15px; font-weight: var(--weight-regular); color: inherit; text-align: left; }
  .always { height: 18px; padding: 0 7px; border-radius: 9px; background: var(--accent-soft); font-size: 10px; line-height: 18px; font-weight: var(--weight-light); }
  .body { display: flex; flex-direction: column; gap: 6px; text-align: left; color: inherit; }
  .keys { display: flex; flex-wrap: wrap; gap: 4px; }
  .key { height: 20px; padding: 0 8px; border-radius: 6px; border: 1px solid rgba(255, 198, 221, 0.55); color: var(--accent); font-size: 10.5px; line-height: 18px; }
  .content { font-size: 12.5px; line-height: 1.7; opacity: 0.85; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
  .fab {
    position: absolute; right: 24px; bottom: calc(24px + var(--safe-bottom)); width: 56px; height: 56px; border-radius: 50%; display: flex; align-items: center; justify-content: center;
    background: var(--pill-bg); color: var(--pill-text); box-shadow: 0 0 0 5px rgba(255, 255, 255, 0.06), var(--pill-glow);
  }
}
</style>
