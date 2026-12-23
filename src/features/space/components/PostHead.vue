<script setup lang="ts">
// 動態的開頭：誰、什麼時候、在哪裡、什麼心情。
import { useI18n } from '@/core/i18n'
import { Icon } from '@/ui'
import { MOOD_ICONS } from '../logic/moods'
import { timeText } from '../logic/time'
import type { SpacePost } from '../types'
import Face from './Face.vue'

defineProps<{ post: SpacePost; now: number }>()
const emit = defineEmits<{ menu: [] }>()
const { t } = useI18n()
</script>

<template>
  <header class="head">
    <Face :who="post.who" :by="post" :size="42" />
    <span class="meta">
      <span class="top"><span class="name">{{ post.who.name }}</span><span v-if="post.topic" class="tag">{{ post.topic }}</span><Icon v-if="post.pinned" name="star" :size="13" role="img" :aria-label="t('space.pinned')" /></span>
      <span class="time">{{ timeText(post, now) }}<template v-if="post.place">{{ t('space.at', { place: post.place }) }}</template></span>
    </span>
    <span v-if="post.mood" class="mood" :data-mood="post.mood"><Icon :name="MOOD_ICONS[post.mood]" :size="14" />{{ t(`space.moods.${post.mood}`) }}</span>
    <button type="button" class="more" :aria-label="t('common.more')" @click="emit('menu')"><Icon name="more" :size="20" /></button>
  </header>
</template>

<style scoped>
@layer features {
  .head { display: flex; align-items: center; gap: 10px; }
  .meta { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 3px; }
  .top { display: flex; align-items: center; gap: 6px; min-width: 0; }
  .name { font-size: 14px; letter-spacing: 0.5px; }
  .name, .time { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .time { font-size: 12px; opacity: 0.85; }
  .tag { flex: none; padding: 1px 8px; border-radius: var(--radius-pill); background: rgb(var(--mint-rgb) / 0.22); border: 1px solid rgb(var(--mint-rgb) / 0.45); font-size: 11px; line-height: 1.5; }
  .mood { --tint: var(--lilac-rgb); flex: none; display: inline-flex; align-items: center; gap: 4px; padding: 3px 9px 3px 7px; border-radius: var(--radius-pill); background: rgb(var(--tint) / 0.24); border: 1px solid rgb(var(--tint) / 0.5); font-size: 11.5px; }
  .mood[data-mood='joy'], .mood[data-mood='hope'] { --tint: var(--lemon-rgb); }
  .mood[data-mood='love'], .mood[data-mood='angry'] { --tint: var(--rose-rgb); }
  .mood[data-mood='sad'], .mood[data-mood='blank'] { --tint: var(--mint-rgb); }
  .more { flex: none; width: 36px; height: 44px; margin-inline-end: -8px; display: grid; place-items: center; opacity: 0.75; }
  .more:hover { opacity: 1; }
}
</style>
