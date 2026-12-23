<script setup lang="ts">
// 誰、什麼心情；第二行是時間、地點和分類。頭像由 PostCard 放。
import { useI18n } from '@/core/i18n'
import { Icon } from '@/ui'
import { MOOD_ICONS } from '../logic/moods'
import { timeText } from '../logic/time'
import type { SpacePost } from '../types'

defineProps<{ post: SpacePost; now: number }>()
const emit = defineEmits<{ menu: [] }>()
const { t } = useI18n()
</script>

<template>
  <header class="head">
    <span class="meta">
      <span class="top"><span class="name">{{ post.who.name }}</span><span v-if="post.mood" class="mood"><Icon :name="MOOD_ICONS[post.mood]" :size="14" />{{ t(`space.moods.${post.mood}`) }}</span></span>
      <span class="sub"><Icon v-if="post.pinned" name="star" :size="12" role="img" :aria-label="t('space.pinned')" />{{ timeText(post, now) }}<template v-if="post.place">{{ t('space.at', { place: post.place }) }}</template><span v-if="post.topic" class="topic">{{ t('space.topic', { name: post.topic }) }}</span></span>
    </span>
    <button type="button" class="more" :aria-label="t('common.more')" @click="emit('menu')"><Icon name="more" :size="20" /></button>
  </header>
</template>

<style scoped>
@layer features {
  .head { min-width: 0; display: flex; align-items: flex-start; }
  .meta { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 1px; padding-top: 1px; }
  .top { display: flex; align-items: center; gap: 8px; min-width: 0; }
  .name { font-size: 15px; font-weight: var(--weight-medium); line-height: 1.45; letter-spacing: 0.3px; }
  .mood { flex: none; display: inline-flex; align-items: center; gap: 4px; font-size: 12.5px; color: var(--text-faint); }
  .sub { font-size: 12.5px; line-height: 1.5; color: var(--text-faint); }
  .name, .sub { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .sub :deep(svg) { display: inline-block; margin-inline-end: 4px; vertical-align: -1px; }
  .topic { margin-inline-start: 8px; }
  .more { flex: none; width: 44px; height: 44px; margin: -2px -12px -6px 0; display: grid; place-items: center; color: var(--text-faint); }
  .more :deep(svg) { transform: rotate(90deg); stroke-width: 2.6; }
  .more:hover { color: inherit; }
}
</style>
