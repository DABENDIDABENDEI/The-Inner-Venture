<script setup lang="ts">
// 隨筆列表：卡片顯示日期、天氣、標題和前兩行；頂欄右上寫新的一篇。
import { useI18n } from '@/core/i18n'
import { featureRoute, useRepoQuery } from '@/core/feature'
import { AppScreen, AsyncBlock, EmptyState, GlassCard, Icon } from '@/ui'
import type { NotesRepo } from '../data/repo'

const { t } = useI18n()
const { data, loading, error, reload } = useRepoQuery('notes', (r: NotesRepo) => r.list())
</script>

<template>
  <AppScreen screen="notes-list" feature="notes" :title="t('notes.title')" back-to="/">
    <template #end>
      <RouterLink :to="featureRoute('notes', 'edit')" data-part="button" data-state="round" :aria-label="t('notes.write')"><Icon name="edit" /></RouterLink>
    </template>
    <AsyncBlock :loading="loading" :error="error" @retry="reload">
      <EmptyState v-if="!data?.length" :whisper="t('notes.emptyWhisper')" />
      <div v-else class="list">
        <RouterLink v-for="n in data" :key="n.id" :to="featureRoute('notes', 'edit', { id: n.id })" class="link">
          <GlassCard as="article" radius="card" pad="16px 18px" class="card">
            <div class="top"><span>{{ n.date }}</span><span>{{ t(`notes.mood.${n.mood}`) }}</span></div>
            <h2>{{ n.title }}</h2>
            <p>{{ n.body }}</p>
            <div v-if="n.whisper" class="serif wh">{{ n.whisper }}</div>
          </GlassCard>
        </RouterLink>
      </div>
    </AsyncBlock>
  </AppScreen>
</template>

<style scoped>
@layer features {
  .list { display: flex; flex-direction: column; gap: var(--space-4); padding-bottom: var(--space-4); }
  .link { color: inherit; text-decoration: none; }
  .card { display: flex; flex-direction: column; gap: 6px; }
  .top { display: flex; justify-content: space-between; font-size: 12px; letter-spacing: 1px; opacity: 0.92; }
  h2 { font-size: 16px; font-weight: var(--weight-regular); letter-spacing: 1px; }
  p { font-size: 14px; line-height: 1.7; opacity: 0.94; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; white-space: pre-line; }
  .wh { font-size: 15px; opacity: 0.8; white-space: pre-line; }
}
</style>
