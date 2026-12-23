<script setup lang="ts">
// 播放進度條：可以點或拖。thin：主畫面小組件用的細線版本。
import { onBeforeUnmount, ref } from 'vue'
import { mss } from '../logic/text'
const props = defineProps<{ progress: number; position: number; duration: number; thin?: boolean; inline?: boolean; label: string }>()
const emit = defineEmits<{ seek: [ratio: number] }>()
const preview = ref<number>()
let pointer: number | undefined
let frame = 0
function ratio(e: PointerEvent) {
  const r = (e.currentTarget as HTMLElement).getBoundingClientRect()
  return Math.max(0, Math.min(1, (e.clientX - r.left) / Math.max(1, r.width)))
}
function start(e: PointerEvent) {
  if (!e.isPrimary || e.button !== 0) return
  pointer = e.pointerId
  const track = e.currentTarget as HTMLElement
  track.setPointerCapture(pointer)
  preview.value = ratio(e)
}
function move(e: PointerEvent) {
  if (pointer !== e.pointerId) return
  const next = ratio(e)
  cancelAnimationFrame(frame)
  frame = requestAnimationFrame(() => { preview.value = next })
}
function cancel() {
  cancelAnimationFrame(frame)
  pointer = undefined
  preview.value = undefined
}
function end(e: PointerEvent) {
  if (pointer !== e.pointerId) return
  emit('seek', ratio(e))
  cancel()
}
onBeforeUnmount(cancel)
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
      class="track" :style="{ '--ratio': preview ?? progress }" role="slider" tabindex="0" :aria-label="label" :aria-valuemin="0" :aria-valuemax="Math.round(duration)"
      :aria-valuenow="Math.round(position)" :aria-valuetext="mss(position)" data-draggable @pointerdown="start" @pointermove="move"
      @pointerup="end" @pointercancel="cancel" @lostpointercapture="cancel" @click.stop @keydown="onKey"
    >
      <div class="rail"><div class="fill" /></div>
      <span class="thumb" />
    </div>
    <span v-if="inline" class="time">{{ mss(duration) }}</span>
    <div v-else class="times"><span>{{ mss(position) }}</span><span>{{ mss(duration) }}</span></div>
  </div>
</template>

<style scoped>
@layer features {
  .inline { display: flex; align-items: center; gap: 10px; font-size: 11px; opacity: 0.85; }
  .track { position: relative; flex: 1; height: 32px; display: flex; align-items: center; cursor: pointer; touch-action: pan-y pinch-zoom; }
  .track::before { content: ""; position: absolute; inset: -6px 0; }
  .rail { width: 100%; height: 3px; border-radius: 2px; background: var(--track); }
  .fill { transform-origin: left; transform: scaleX(var(--ratio)); height: 100%; border-radius: 2px; background: var(--text); box-shadow: 0 0 8px rgb(var(--halo-rgb) / 0.8); }
  .thumb { left: calc(var(--ratio) * 100%); position: absolute; top: 50%; width: 13px; height: 13px; margin: -6.5px 0 0 -6.5px; border-radius: 50%; background: var(--text); box-shadow: var(--play-glow, 0 0 10px rgb(var(--halo-rgb))); }
  .thin .rail { height: 1px; }
  .thin .fill { box-shadow: none; }
  .thin .thumb { width: 9px; height: 9px; margin: -4.5px 0 0 -4.5px; }
  .times { display: flex; justify-content: space-between; margin-top: 2px; font-size: 11px; opacity: 0.75; }
}
</style>
