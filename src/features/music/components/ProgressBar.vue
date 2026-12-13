<script setup lang="ts">
// 播放進度條：可以點或拖。thin：主畫面小組件用的細線版本。
import { mss } from '../logic/text'
const props = defineProps<{ progress: number; position: number; duration: number; thin?: boolean; inline?: boolean; label: string }>()
const emit = defineEmits<{ seek: [ratio: number] }>()
function seekAt(e: PointerEvent): void {
  const el = e.currentTarget as HTMLElement
  const r = el.getBoundingClientRect()
  if (r.width > 0) emit('seek', (e.clientX - r.left) / r.width)
}
function onKey(e: KeyboardEvent): void {
  const step = 5 / Math.max(1, props.duration)
  if (e.key === 'ArrowRight') emit('seek', props.progress + step)
  if (e.key === 'ArrowLeft') emit('seek', props.progress - step)
}
</script>

<template>
  <div class="pb" :class="{ thin, inline }" data-part="progress">
    <span v-if="inline" class="time">{{ mss(position) }}</span>
    <div
      class="track" role="slider" tabindex="0" :aria-label="label" :aria-valuemin="0" :aria-valuemax="Math.round(duration)"
      :aria-valuenow="Math.round(position)" :aria-valuetext="mss(position)" @pointerdown="seekAt" @keydown="onKey"
    >
      <div class="rail"><div class="fill" :style="{ width: `${progress * 100}%` }" /></div>
      <span class="thumb" :style="{ left: `${progress * 100}%` }" />
    </div>
    <span v-if="inline" class="time">{{ mss(duration) }}</span>
    <div v-else class="times"><span>{{ mss(position) }}</span><span>{{ mss(duration) }}</span></div>
  </div>
</template>

<style scoped>
@layer features {
  .inline { display: flex; align-items: center; gap: 10px; font-size: 11px; opacity: 0.85; }
  .track { position: relative; flex: 1; height: 16px; display: flex; align-items: center; cursor: pointer; touch-action: none; }
  .rail { width: 100%; height: 3px; border-radius: 2px; background: var(--track); }
  .fill { height: 100%; border-radius: 2px; background: var(--text); box-shadow: 0 0 8px rgba(190, 205, 255, 0.8); }
  .thumb { position: absolute; top: 50%; width: 13px; height: 13px; margin: -6.5px 0 0 -6.5px; border-radius: 50%; background: #FFFFFF; box-shadow: 0 0 10px #BFD0FF; }
  .thin .rail { height: 1px; }
  .thin .fill { box-shadow: none; }
  .thin .thumb { width: 9px; height: 9px; margin: -4.5px 0 0 -4.5px; }
  .times { display: flex; justify-content: space-between; margin-top: 2px; font-size: 11px; opacity: 0.75; }
}
</style>
