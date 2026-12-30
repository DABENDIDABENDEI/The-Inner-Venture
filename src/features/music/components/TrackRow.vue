<script setup lang="ts">
// 列表裡的一首歌：正在播放時編號變成跳動的音量條、歌名變粉色。
import { useI18n } from '@/core/i18n'
import CoverTile from './CoverTile.vue'
import IconBtn from './IconBtn.vue'
import type { Track } from '../types'
defineProps<{ track: Track; index: number; faved?: boolean; current?: boolean; playing?: boolean }>()
defineEmits<{ open: []; fav: []; more: [] }>()
const { t } = useI18n()
</script>

<template>
  <div class="row" data-part="list-row" :data-state="current ? 'current' : undefined">
    <button type="button" class="main" :aria-label="t('music.song.play', { title: track.title })" @click="$emit('open')">
      <span v-if="current" class="eq" :class="{ live: playing }" :aria-label="t('music.nowPlaying')"><i /><i /><i /></span>
      <span v-else class="no">{{ String(index + 1).padStart(2, '0') }}</span>
      <CoverTile :item="track" :size="44" />
      <span class="txt"><span class="name">{{ track.title }}</span><span class="meta">{{ track.artist }}</span></span>
    </button>
    <IconBtn icon="heart" :filled="faved" :pressed="faved" :label="faved ? t('music.unfav') : t('music.fav')" @click="$emit('fav')" />
    <IconBtn icon="more" :label="t('music.moreOf', { name: track.title })" class="narrow" @click="$emit('more')" />
  </div>
</template>

<style scoped>
@layer features {
  .row { height: 56px; display: flex; align-items: center; }
  .main { flex: 1; min-width: 0; height: 100%; display: flex; align-items: center; gap: 12px; color: inherit; text-align: start; }
  .no, .eq { width: 20px; flex: none; font-size: 11px; opacity: 0.6; text-align: center; }
  .eq { height: 14px; display: flex; align-items: flex-end; justify-content: center; gap: 2px; opacity: 1; }
  .eq i { width: 3px; height: 100%; border-radius: 1px; background: var(--accent); box-shadow: var(--accent-glow); transform-origin: bottom; }
  .eq i:nth-child(1) { transform: scaleY(0.5); }
  .eq i:nth-child(3) { transform: scaleY(0.7); }
  .live i { background: var(--text); }
  .txt { min-width: 0; display: flex; flex-direction: column; }
  .name { font-size: 14px; font-weight: var(--weight-regular); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  [data-state='current'] .name { color: var(--accent); text-shadow: 0 0 8px rgb(var(--rose-soft-rgb) / 0.6); }
  .meta { font-size: 10.5px; opacity: 0.7; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .narrow { width: 32px; }
}
</style>
