<script setup lang="ts">
// 格子牆：三個一排，有圖的放圖，沒圖的把字寫在彩色底上。
import { computed } from 'vue'
import { featureRoute } from '@/core/feature'
import { useI18n } from '@/core/i18n'
import { Icon } from '@/ui'
import { hashOf, mediaOf } from '../logic/look'
import { PAPERS, type SpacePost } from '../types'
import PaperBlock from './PaperBlock.vue'
import SpacePhoto from './SpacePhoto.vue'

const props = defineProps<{ posts: SpacePost[] }>()
const { t } = useI18n()
const tiles = computed(() => props.posts.map((post) => {
  const media = mediaOf(post)
  // 格子小，明信片的字放不下，只留顏色。
  return { post, first: media[0], many: media.length > 1, paper: post.paper ?? PAPERS[hashOf(post.id) % PAPERS.length] }
}))
</script>

<template>
  <div class="grid">
    <RouterLink v-for="x in tiles" :key="x.post.id" :to="featureRoute('space', 'post', { id: x.post.id })" class="tile" :aria-label="x.post.text || t('space.photoOnly')">
      <SpacePhoto v-if="x.first" v-bind="x.first" bare /><PaperBlock v-else :paper="x.paper" :text="x.post.text" size="tile" />
      <span v-if="x.post.pinned || x.many" class="mark"><Icon v-if="x.post.pinned" name="star" :size="14" /><Icon v-if="x.many" name="image" :size="14" /></span>
    </RouterLink>
  </div>
</template>

<style scoped>
@layer features {
  .grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 2px; overflow: hidden; }
  .tile { position: relative; aspect-ratio: 1; color: inherit; text-decoration: none; }
  .tile :deep([data-part='photo']) { border: 0; border-radius: 0; }
  .tile:hover { opacity: 0.88; }
  .mark { position: absolute; right: 6px; top: 6px; display: flex; gap: 4px; padding: 4px; border-radius: 10px; background: rgb(var(--paper-ink-rgb) / 0.5); color: rgb(var(--paper-base-rgb)); }
}
</style>
