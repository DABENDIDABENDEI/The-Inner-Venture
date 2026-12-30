<script setup lang="ts">
// 群通話的成員：誰在說話就亮起來，還沒接的一閃一閃，沒接或先走的變淡。人多時縮小，一排放得下的放一排。
import { computed } from 'vue'
import { useI18n } from '@/core/i18n'
import { AvatarBlob } from '@/ui'
import type { Seat } from '../logic/call/seats'

const props = defineProps<{ seats: Seat[]; speaker?: string; ringing: boolean }>()
const { t } = useI18n()
/** 幾個人排一列、頭像多大。 */
const plan = computed(() => {
  const n = props.seats.length
  if (n <= 2) return { cols: n, size: 104 }
  if (n <= 4) return { cols: n === 3 ? 3 : 2, size: n === 3 ? 82 : 76 }
  if (n <= 6) return { cols: 3, size: 66 }
  return n <= 8 ? { cols: 4, size: 52 } : { cols: 6, size: 40 }
})
</script>

<template>
  <ul class="seats" :aria-label="t('chat.call.seats')" :style="{ '--cols': plan.cols, '--size': `${plan.size}px` }">
    <li v-for="s in seats" :key="s.id" :data-state="s.state" :data-speaking="speaker === s.id || undefined" :data-ringing="(ringing && s.state === 'waiting') || undefined">
      <span class="face"><i /><i /><AvatarBlob :seed="s.seed" :asset-id="s.avatarId" :size="plan.size" shape="round" /></span>
      <b>{{ s.name }}</b>
      <span class="state"><template v-if="s.state !== 'here'">{{ t(`chat.call.seat.${s.state}`) }}</template></span>
    </li>
  </ul>
</template>

<style scoped>
@layer features {
  .seats { margin: 0; padding: 0 12px; list-style: none; display: grid; grid-template-columns: repeat(var(--cols), minmax(0, calc(var(--size) + 46px))); justify-content: center; gap: 12px 6px; }
  li { min-width: 0; display: grid; justify-items: center; gap: 1px; transition: opacity 0.4s; }
  .face { position: relative; display: grid; margin-bottom: 7px; border-radius: 50%; transition: scale 0.45s cubic-bezier(.2, .9, .3, 1.3); }
  .face > * { grid-area: 1 / 1; }
  .face :deep([data-part='avatar']) { border: 0; box-shadow: 0 14px 34px -16px rgb(var(--call-shade-rgb) / 0.8); transition: filter 0.4s; }
  .face i { border-radius: 50%; background: rgb(var(--call-ink-rgb) / 0.2); opacity: 0; }
  b { max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 13.5px; font-weight: 500; opacity: 0.85; }
  .state { min-height: 17px; font-size: 12px; line-height: 17px; opacity: 0.7; white-space: nowrap; }
  [data-speaking] .face { scale: 1.09; box-shadow: 0 0 0 3px rgb(var(--call-ink-rgb) / 0.85); }
  [data-speaking] .face i { animation: ripple 2.2s ease-out infinite; }
  .face i:nth-child(2) { animation-delay: 1.1s; }
  [data-speaking] b { opacity: 1; }
  [data-state='waiting'] .face :deep([data-part='avatar']) { filter: saturate(0.4) brightness(0.8); }
  [data-ringing] .face { animation: ring 1.6s ease-in-out infinite; }
  [data-state='away'], [data-state='left'] { opacity: 0.45; }
  :is([data-state='away'], [data-state='left']) .face :deep([data-part='avatar']) { filter: grayscale(1); }
  @container call (max-height: 620px) { .seats { zoom: 0.8; } }
  /* 手機橫放：全部排成一排。 */
  @container call (max-height: 460px) { .seats { zoom: 0.7; display: flex; gap: 4px; } li { flex: 0 1 calc(var(--size) + 46px); } }
  @keyframes ripple { from { scale: 1; opacity: 0.8; } to { scale: 1.55; opacity: 0; } }
  @keyframes ring { 50% { opacity: 0.55; } }
  @media (prefers-reduced-motion: reduce) { .face, [data-speaking] .face i, [data-ringing] .face { animation: none; transition: none; } }
}
</style>
