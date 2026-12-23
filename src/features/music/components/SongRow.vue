<script setup lang="ts">
// 搜尋結果的一首歌：關鍵字標粉色、原唱／現場小標籤、收藏／加入收藏夾／更多。
import { computed } from 'vue'
import { useI18n } from '@/core/i18n'
import IconBtn from './IconBtn.vue'
import type { Track } from '../types'
import { splitHighlight } from '../logic/text'
const props = defineProps<{ track: Track; query: string; current?: boolean }>()
defineEmits<{ play: []; fav: []; add: []; more: [] }>()
const { t } = useI18n()
const parts = computed(() => splitHighlight(props.track.title, props.query))
const meta = computed(() => {
  const tr = props.track
  if (tr.album) return t('music.song.withAlbum', { artist: tr.artist, album: tr.album })
  return tr.note ? `${tr.artist} · ${tr.note}` : tr.artist
})
</script>

<template>
  <div class="row" data-part="list-row" :data-state="current ? 'current' : undefined">
    <button type="button" class="main" :aria-label="t('music.song.play', { title: track.title })" @click="$emit('play')">
      <span class="title"><span v-for="(p, i) in parts" :key="i" :class="{ hit: p.hit }">{{ p.text }}</span></span>
      <span class="meta">
        <span v-if="track.tag" class="tag" :data-tag="track.tag">{{ t(`music.tag.${track.tag}`) }}</span>
        <span class="ell">{{ meta }}</span>
      </span>
    </button>
    <IconBtn icon="heart" :filled="track.faved" :pressed="track.faved" :label="track.faved ? t('music.unfav') : t('music.fav')" @click="$emit('fav')" />
    <IconBtn icon="list-add" :label="t('music.addTo')" @click="$emit('add')" />
    <IconBtn icon="more" :label="t('music.more')" class="narrow" @click="$emit('more')" />
  </div>
</template>

<style scoped>
@layer features {
  .row { height: 60px; display: flex; align-items: center; gap: 4px; }
  .row[data-state='current'] { margin-left: -12px; padding-left: 10px; border-left: 2px solid var(--accent); }
  .main { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; text-align: left; color: inherit; }
  .title { font-size: 14.5px; font-weight: var(--weight-regular); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 100%; }
  .hit { color: var(--accent); text-shadow: 0 0 8px rgb(var(--rose-soft-rgb) / 0.6); }
  .meta { display: flex; align-items: center; gap: 6px; min-width: 0; max-width: 100%; font-size: 11px; opacity: 0.75; }
  .tag { flex: none; height: 16px; padding: 0 5px; border: 1px solid rgb(var(--rose-soft-rgb) / 0.6); border-radius: 5px; font-size: 9.5px; line-height: 15px; color: var(--accent); }
  .ell { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .narrow { width: 28px; }
}
</style>
