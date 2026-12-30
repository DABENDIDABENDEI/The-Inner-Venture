<script setup lang="ts">
// 動態附上的歌、隨筆、照片：點開回到原本的 App。
import { computed } from 'vue'
import { featureRoute, isUsable, type ShareCard } from '@/core/feature'
import { CardCover, Icon } from '@/ui'

const props = defineProps<{ card: ShareCard; still?: boolean }>()
const to = computed(() => {
  const link = props.card.link
  return !props.still && link && isUsable(link.feature) ? featureRoute(link.feature, link.screen, link.query) : undefined
})
</script>

<template>
  <component :is="to ? 'RouterLink' : 'span'" :to="to" class="card">
    <CardCover :seed="card.seed" :src="card.src" :icon="card.icon" :size="40" />
    <span class="main"><span class="title">{{ card.title }}</span><span v-if="card.note" class="note">{{ card.note }}</span></span>
    <Icon v-if="to" name="forward" :size="16" />
  </component>
</template>

<style scoped>
@layer features {
  .card { display: flex; align-items: center; gap: 10px; padding: 8px 12px 8px 8px; border: 1px solid var(--row-border); border-radius: 16px; background: var(--row-bg); color: inherit; text-decoration: none; text-align: start; }
  a.card:hover { border-color: currentColor; }
  .main { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
  .title { font-size: 13.5px; }
  .note { font-size: 12px; opacity: 0.8; }
  .title, .note { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
}
</style>
