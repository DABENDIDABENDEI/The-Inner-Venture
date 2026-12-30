<script setup lang="ts">
// 列表頁上方：大封面、名字、統計。收藏的歌在封面角落有愛心。
import { useI18n } from '@/core/i18n'
import { Icon } from '@/ui'
import CoverTile from './CoverTile.vue'
import { mss } from '../logic/text'
import type { TrackList } from '../types'
defineProps<{ item: TrackList; count: number; seconds: number }>()
const { t } = useI18n()
</script>

<template>
  <section class="hero" :aria-label="item.name">
    <span class="cv">
      <CoverTile :item="item" :size="128" class="big" />
      <span v-if="item.kind === 'faved' || item.role === 'liked'" class="heart"><Icon name="heart" :size="14" class="fill" /></span>
    </span>
    <div class="txt">
      <span class="kicker">{{ t(`music.collection.kicker.${item.kind}`) }}</span>
      <span class="name">{{ item.name }}</span>
      <span v-if="item.owner" class="meta">{{ t('music.collection.owner', { name: item.owner }) }}</span>
      <span class="meta">{{ [t('music.library.count', { n: count }), seconds ? mss(seconds) : ''].filter(Boolean).join(' · ') }}</span>
    </div>
  </section>
</template>

<style scoped>
@layer features {
  /* 封面外面有一圈，要留位置才不會被切掉。 */
  .hero { padding: 8px 6px 0; display: flex; gap: 18px; align-items: center; flex: none; }
  .cv { position: relative; flex: none; }
  .big { border-radius: 28px; box-shadow: 0 0 0 6px rgb(var(--line-rgb) / 0.08), 0 0 18px rgb(var(--halo-rgb) / 0.6), 0 0 40px rgb(var(--halo-rgb) / 0.3); }
  .heart { position: absolute; right: 10px; bottom: 10px; width: 30px; height: 30px; border-radius: 50%; background: rgb(var(--well-rgb) / 0.6); display: flex; align-items: center; justify-content: center; }
  .fill { fill: var(--accent); stroke: var(--accent); }
  .txt { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 4px; }
  .kicker { font-size: 11px; letter-spacing: 2px; opacity: 0.7; }
  .name { font-size: 24px; font-weight: var(--weight-regular); letter-spacing: 2px; line-height: 1.2; overflow-wrap: anywhere; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
  .meta { font-size: 11px; opacity: 0.75; }
}
</style>
