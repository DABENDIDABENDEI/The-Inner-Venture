<script setup lang="ts">
// 播放控制列。lead：最左邊放循環還是收藏；list：最右邊要不要播放清單。
import { useI18n } from '@/core/i18n'
import { Icon } from '@/ui'
import IconBtn from './IconBtn.vue'
withDefaults(defineProps<{ playing: boolean; big?: number; lead?: 'repeat' | 'fav' | 'none'; faved?: boolean; list?: boolean; spread?: boolean }>(), {
  big: 68, lead: 'none', list: false, spread: true,
})
defineEmits<{ toggle: []; prev: []; next: []; fav: []; list: []; repeat: [] }>()
const { t } = useI18n()
</script>

<template>
  <div class="ctl" :class="{ spread }" data-part="player-controls">
    <IconBtn v-if="lead === 'repeat'" icon="repeat" :label="t('music.repeat')" @click="$emit('repeat')" />
    <IconBtn
      v-else-if="lead === 'fav'" icon="heart" :filled="faved" :pressed="faved"
      :label="faved ? t('music.unfav') : t('music.fav')" @click="$emit('fav')"
    />
    <IconBtn icon="prev" :label="t('music.prev')" @click="$emit('prev')" />
    <button
      type="button" class="play" :style="{ width: `${big}px`, height: `${big}px` }"
      :aria-label="playing ? t('music.pause') : t('music.play')" :data-state="playing ? 'playing' : 'paused'" @click="$emit('toggle')"
    >
      <Icon :name="playing ? 'pause' : 'play'" :size="Math.round(big * 0.34)" />
    </button>
    <IconBtn icon="next" :label="t('music.next')" @click="$emit('next')" />
    <IconBtn v-if="list" icon="list" :label="t('music.queue')" @click="$emit('list')" />
  </div>
</template>

<style scoped>
@layer features {
  .ctl { display: flex; align-items: center; justify-content: center; gap: 34px; }
  .spread { justify-content: space-between; gap: 0; }
  .play {
    flex: none; border-radius: 50%; display: flex; align-items: center; justify-content: center;
    background: var(--pill-bg); color: var(--pill-text); text-shadow: none;
    box-shadow: 0 0 0 6px rgb(var(--line-rgb) / 0.12), 0 0 22px rgb(var(--halo-rgb) / 0.7);
    transition: transform 0.12s ease;
  }
  .play:active { transform: scale(0.95); }
  .play :deep(svg) { fill: currentColor; }
}
</style>
