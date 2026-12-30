<script setup lang="ts">
// 搜尋結果最上面的歌手卡。
import { useI18n } from '@/core/i18n'
import { GlassCard, Icon } from '@/ui'
import CoverTile from './CoverTile.vue'
import type { TrackList } from '../types'
defineProps<{ artist: TrackList; faved: number; to?: object }>()
defineEmits<{ play: [] }>()
const { t } = useI18n()
</script>

<template>
  <GlassCard class="ac" pad="0 14px 0 16px" :aria-label="t('music.cats.artists')">
    <CoverTile :item="artist" :size="64" shape="round" class="orb" />
    <component :is="to ? 'RouterLink' : 'div'" :to="to" class="txt">
      <div class="kicker">{{ t('music.artist.kicker') }}</div>
      <div class="name">{{ artist.name }}</div>
      <div class="meta">{{ t('music.artist.meta', { faved }) }}</div>
    </component>
    <button type="button" class="go" :aria-label="t('music.artist.play', { name: artist.name })" @click="$emit('play')">
      <Icon name="play" :size="20" />
    </button>
  </GlassCard>
</template>

<style scoped>
@layer features {
  .ac { margin-top: 10px; height: 100px; display: flex; align-items: center; gap: 14px; }
  .orb { box-shadow: 0 0 0 4px rgb(var(--line-rgb) / 0.12), 0 0 14px rgb(var(--halo-rgb) / 0.6); }
  .txt { flex: 1; min-width: 0; color: inherit; text-decoration: none; }
  .kicker { font-size: 10.5px; letter-spacing: 2px; opacity: 0.7; }
  .name { font-size: 19px; font-weight: var(--weight-regular); line-height: 1.3; }
  .meta { font-size: 11px; opacity: 0.75; }
  .go {
    width: 48px; height: 48px; flex: none; padding-left: 3px; border-radius: 50%; display: flex; align-items: center; justify-content: center;
    background: var(--pill-bg); color: var(--pill-text); box-shadow: 0 0 16px rgb(var(--halo-rgb) / 0.7);
  }
  .go :deep(svg) { fill: currentColor; }
}
</style>
