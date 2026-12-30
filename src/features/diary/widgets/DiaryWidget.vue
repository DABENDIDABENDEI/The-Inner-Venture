<script setup lang="ts">
// 主畫面的日記本：最近換手的那本。2x2 是封面和現在在誰那裡；4x1 是一長條。點封面翻開，點文字看所有日記本。
import { computed, onUnmounted } from 'vue'
import { on } from '@/core/events'
import { featureRoute, useRepoQuery, type WidgetSize } from '@/core/feature'
import { useI18n } from '@/core/i18n'
import { listCharacters } from '@/core/identity'
import { GlassCard } from '@/ui'
import BookCover from '../components/BookCover.vue'
import type { DiaryRepo } from '../data/repo'

defineProps<{ size?: WidgetSize }>()
const { t } = useI18n()
const { data, refresh } = useRepoQuery('diary', async (r: DiaryRepo) => ({ info: (await r.books())[0], cards: await listCharacters() }))
onUnmounted(on('diary:changed', () => { void refresh() }))
const info = computed(() => data.value?.info)
const name = computed(() => data.value?.cards.find((c) => c.id === info.value?.book.id)?.name ?? '')
const line = computed(() => (!info.value ? t('diary.start') : info.value.unread ? t('diary.state.unread', { n: info.value.unread }) : t(`diary.state.${info.value.book.holder}`, { name: name.value })))
</script>

<template>
  <GlassCard class="w" :data-size="size" pad="0">
    <div class="in" :data-unread="info?.unread || undefined">
      <RouterLink v-if="info" class="book" :to="featureRoute('diary', 'book', { with: info.book.id })" :aria-label="t('diary.with', { name })"><BookCover :book="info.book" :name="name" :sticker-size="size === '4x1' ? 16 : 24" /></RouterLink>
      <RouterLink class="text" :to="featureRoute('diary', 'home')"><b>{{ info ? name : t('diary.name') }}</b><span>{{ line }}</span></RouterLink>
    </div>
  </GlassCard>
</template>

<style scoped>
@layer features {
  .w { height: var(--square-height, 168px); overflow: hidden; }
  .w[data-size='4x1'] { height: var(--strip-height, 74px); }
  .in { height: 100%; padding: 14px; display: flex; flex-direction: column; justify-content: space-between; align-items: center; gap: 10px; }
  a { color: inherit; text-decoration: none; }
  .book { width: auto; height: 62%; min-height: 0; aspect-ratio: 0.72; rotate: -4deg; }
  .text { width: 100%; min-width: 0; display: grid; gap: 1px; text-align: center; font-size: 11.5px; line-height: 1.4; color: var(--text-soft); }
  .text > * { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
  b { font-size: 13.5px; font-weight: 500; color: var(--text); }
  [data-unread] .text span { color: var(--accent); }
  [data-size='4x1'] .in { flex-direction: row; justify-content: flex-start; gap: 16px; padding: 10px 18px; }
  [data-size='4x1'] .book { height: 100%; flex: none; }
  [data-size='4x1'] .text { text-align: start; }
}
</style>
