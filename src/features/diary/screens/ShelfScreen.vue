<script setup lang="ts">
// 書架：和每位角色的那本日記，現在在誰那裡。
import { computed, onUnmounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { on } from '@/core/events'
import { featureRoute, useRepoQuery } from '@/core/feature'
import { useI18n } from '@/core/i18n'
import { listCharacters } from '@/core/identity'
import { AppScreen, AsyncBlock, CompanionSheet, EmptyState, GlassButton, Icon, showToast } from '@/ui'
import BookCover from '../components/BookCover.vue'
import type { DiaryRepo } from '../data/repo'
import { diaryRepo, writing } from '../logic/flow'
import type { BookInfo } from '../types'

const { t } = useI18n()
const router = useRouter()
const adding = ref(false)
const { data, loading, error, reload, refresh } = useRepoQuery('diary', async (r: DiaryRepo) => ({ books: await r.books(), cards: await listCharacters() }))
onUnmounted(on('diary:changed', () => { void refresh() }))
const nameOf = computed(() => new Map(data.value?.cards.map((c) => [c.id, c.name])))
function state({ book, unread }: BookInfo): string {
  if (unread) return t('diary.state.unread', { n: unread })
  if (writing[book.id]) return t('diary.state.writing')
  return t(`diary.state.${book.holder}`, { name: nameOf.value.get(book.id) ?? '' })
}
async function start(id: string): Promise<void> {
  try {
    await (await diaryRepo()).start(id)
    await router.push(featureRoute('diary', 'book', { with: id }))
  } catch { showToast(t('common.error'), 'error') }
}
</script>

<template>
  <AppScreen screen="diary-shelf" feature="diary" :title="t('diary.name')" back-to="/">
    <template #end><GlassButton variant="round" :aria-label="t('diary.start')" @click="adding = true"><Icon name="plus" :size="22" /></GlassButton></template>
    <AsyncBlock :loading="loading" :error="error" :empty="!data?.books.length" @retry="reload">
      <template #empty><EmptyState :text="t('diary.none')"><GlassButton @click="adding = true">{{ t('diary.start') }}</GlassButton></EmptyState></template>
      <div class="shelf">
        <RouterLink v-for="b in data?.books" :key="b.book.id" class="book" :to="featureRoute('diary', 'book', { with: b.book.id })" :data-book="b.book.id" :data-unread="b.unread || undefined">
          <BookCover :book="b.book" :name="nameOf.get(b.book.id) ?? ''" :sticker-size="46" />
          <span class="line"><b>{{ nameOf.get(b.book.id) }}</b><span>{{ state(b) }}</span></span>
        </RouterLink>
      </div>
    </AsyncBlock>
    <CompanionSheet v-model:open="adding" place="diary" :title="t('diary.withWhom')" @pick="start" />
  </AppScreen>
</template>

<style scoped>
@layer features {
  .shelf { display: grid; grid-template-columns: repeat(auto-fill, minmax(138px, 1fr)); gap: 28px 24px; padding: 14px 6px 30px; }
  .book { min-width: 0; max-width: 210px; display: grid; gap: 16px; color: inherit; text-decoration: none; transition: translate 0.25s ease; }
  .book:active { translate: 0 -4px; }
  .line { display: grid; gap: 2px; padding-left: 2px; font-size: 12.5px; line-height: 1.5; color: var(--text-soft); }
  .line b { font-size: 15px; font-weight: 500; color: var(--text); }
  [data-unread] .line span { color: var(--accent); }
  [data-unread] .line span::before { content: ''; display: inline-block; width: 7px; height: 7px; margin-right: 6px; vertical-align: 1px; border-radius: 50%; background: currentColor; }
  @media (hover: hover) { .book:hover { translate: 0 -5px; } }
}
</style>
