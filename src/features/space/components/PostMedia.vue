<script setup lang="ts">
// 動態的圖：一張放大、兩張並排、三張一大兩小、其他排成格子。點一張放大看。
import { computed, ref } from 'vue'
import { useI18n } from '@/core/i18n'
import SpacePhoto from './SpacePhoto.vue'
import PhotoViewer from './PhotoViewer.vue'
import type { SpacePost } from '../types'

const props = defineProps<{ post: Pick<SpacePost, 'photos' | 'images' | 'scenes'> }>()
const { t } = useI18n()
const items = computed(() => [
  ...(props.post.images ?? []).map((assetId) => ({ assetId })),
  ...(props.post.scenes ?? []).map((caption) => ({ caption })),
  ...props.post.photos.map((tone) => ({ tone })),
])
const at = ref(-1)
</script>

<template>
  <div v-if="items.length" class="media" :data-count="Math.min(items.length, 5)" :data-kind="post.scenes?.length ? 'scene' : undefined">
    <button v-for="(p, i) in items" :key="i" type="button" class="one" :aria-label="t('space.viewPhoto', { n: i + 1 })" @click="at = i"><SpacePhoto v-bind="p" /></button>
    <PhotoViewer v-model="at" :items="items" />
  </div>
</template>

<style scoped>
@layer features {
  .media { display: grid; gap: 6px; grid-template-columns: repeat(3, 1fr); }
  .one { display: block; aspect-ratio: 1; min-width: 0; }
  .media[data-count='1'] { grid-template-columns: 1fr; }
  .media[data-count='1'] .one { aspect-ratio: 16 / 10; }
  .media[data-count='2'], .media[data-count='4'] { grid-template-columns: 1fr 1fr; }
  .media[data-count='3'] { grid-template-columns: 2fr 1fr; grid-template-rows: 1fr 1fr; aspect-ratio: 3 / 2; }
  .media[data-count='3'] .one { aspect-ratio: auto; min-height: 0; }
  .media[data-count='3'] .one:first-child { grid-row: span 2; }
  @container phone (min-width: 700px) { .media { max-width: 520px; } }
}
</style>
