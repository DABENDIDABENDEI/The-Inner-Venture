<script setup lang="ts">
// 世界書書架：每本書一張卡（條目數、開關）。關掉的書，聊天時不會用到。
import { listCharacters } from '@/core/identity'
import BookCover from '../components/BookCover.vue'
import { useI18n } from '@/core/i18n'
import { featureRoute, loadRepo, useRepoQuery } from '@/core/feature'
import { AppScreen, AsyncBlock, GlassCard, Icon, ToggleSwitch, showToast } from '@/ui'
import type { WorldbookRepo } from '../data/repo'

const { t } = useI18n()
const { data, loading, error, reload } = useRepoQuery('worldbook', async (r: WorldbookRepo) => ({
  books: await r.list(), cards: await listCharacters(),
}))
async function toggle(id: string, on: boolean): Promise<void> {
  try {
    await (await loadRepo<WorldbookRepo>('worldbook')).setBookOn(id, on)
    const book = data.value?.books.find((b) => b.id === id)
    if (book && data.value) {
      book.on = on
      data.value = { ...data.value }
    }
  } catch { showToast(t('common.error'), 'error') }
}
</script>

<template>
  <AppScreen screen="worldbook-shelf" feature="worldbook" :title="t('worldbook.title')" back-to="/">
    <template #end>
      <RouterLink data-part="button" data-state="round" :to="featureRoute('worldbook', 'edit')" :aria-label="t('worldbook.newBook')"><Icon name="plus" /></RouterLink>
    </template>
    <p class="serif lead">{{ t('worldbook.whisper') }}</p>
    <AsyncBlock :loading="loading" :error="error" @retry="reload">
      <div class="list">
        <GlassCard v-for="b in data?.books" :key="b.id" radius="card" pad="0" class="card" :data-state="b.on ? 'on' : 'off'">
          <RouterLink :to="featureRoute('worldbook', 'book', { id: b.id })" class="main">
            <BookCover :book="b" :cards="data?.cards ?? []" />
            <span class="txt">
              <span class="name">{{ b.name }}</span>
              <span class="meta">{{ t('worldbook.count', { n: b.entries.length }) }}<template v-if="b.binding.kind !== 'global'"> · {{ t('worldbook.' + b.binding.kind) }}</template><template v-if="b.note"> · {{ b.note }}</template></span>
            </span>
          </RouterLink>
          <ToggleSwitch :model-value="b.on" :label="t('worldbook.bookOn', { name: b.name })" class="sw" @update:model-value="toggle(b.id, $event)" />
        </GlassCard>
      </div>
    </AsyncBlock>
  </AppScreen>
</template>

<style scoped>
@layer features {
  .lead { font-size: 17px; opacity: 0.85; margin-bottom: 14px; }
  .list { display: flex; flex-direction: column; gap: var(--space-4); }
  .card { display: flex; align-items: center; padding-inline-end: var(--card-inset); }
  .card[data-state='off'] .spine { opacity: 0.7; }
  @media (hover: hover) and (pointer: fine) {
    .card:has(.main:hover) { border-color: var(--text); }
  }
  .main { border-radius: var(--radius-card); flex: 1; min-width: 0; display: flex; align-items: center; gap: 14px; padding: 16px var(--card-inset); color: inherit; text-decoration: none; }
  @container phone (min-width: 600px) {
    .main { gap: var(--space-5); }
  }
  .txt { min-width: 0; display: flex; flex-direction: column; gap: 4px; }
  .name { font-size: 16px; font-weight: 500; letter-spacing: 1px; }
  .meta { font-size: 13px; line-height: 1.5; opacity: 0.92; }
}
</style>
