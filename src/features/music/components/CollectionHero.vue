<script setup lang="ts">
// 收藏夾頁上方：大封面（角落有愛心）、名字、英文小字、統計。
import { useI18n } from '@/core/i18n'
import { Icon } from '@/ui'
import CoverTile from './CoverTile.vue'
import type { Collection } from '../types'
defineProps<{ item: Collection }>()
const { t } = useI18n()
</script>

<template>
  <section class="hero" :aria-label="item.name">
    <span class="cv">
      <CoverTile :cover="item.cover" :size="128" class="big" />
      <span class="heart"><Icon name="heart" :size="14" class="fill" /></span>
    </span>
    <div class="txt">
      <span class="kicker">{{ t('music.collection.kicker') }}</span>
      <span class="name">{{ item.name }}</span>
      <span v-if="item.whisper" class="serif whisper">{{ item.whisper }}</span>
      <span class="meta">{{ t('music.collection.meta', { n: item.count, minutes: item.minutes ?? 0, created: item.created ?? '' }) }}</span>
    </div>
  </section>
</template>

<style scoped>
@layer features {
  .hero { display: flex; gap: 16px; align-items: center; flex: none; }
  .cv { position: relative; flex: none; }
  .big { border-radius: 28px; box-shadow: 0 0 0 6px rgb(var(--line-rgb) / 0.08), 0 0 18px rgb(var(--halo-rgb) / 0.6), 0 0 40px rgb(var(--halo-rgb) / 0.3); }
  .heart { position: absolute; right: 10px; bottom: 10px; width: 30px; height: 30px; border-radius: 50%; background: rgb(var(--well-rgb) / 0.6); display: flex; align-items: center; justify-content: center; }
  .fill { fill: var(--accent); stroke: var(--accent); }
  .txt { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 4px; }
  .kicker { font-size: 11px; letter-spacing: 2px; opacity: 0.7; }
  .name { font-size: 24px; font-weight: var(--weight-regular); letter-spacing: 2px; line-height: 1.2; }
  .whisper { font-size: 15px; opacity: 0.85; }
  .meta { font-size: 11px; opacity: 0.75; }
}
</style>
