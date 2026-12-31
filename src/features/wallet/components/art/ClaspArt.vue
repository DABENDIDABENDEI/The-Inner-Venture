<script setup lang="ts">
// 錢包上面的扣子。open：兩邊分開，硬幣掉進去；關上時再合起來。
import type { Wrap } from '../../types'
import { BOLT, HEART, MOON, starPath } from './shapes'

defineProps<{ wrap: Wrap; open?: boolean }>()
</script>

<template>
  <svg class="clasp" viewBox="0 0 160 70" :data-open="open || undefined" aria-hidden="true">
    <rect x="26" y="37" width="108" height="27" rx="13" class="halo" /><rect x="26" y="37" width="108" height="27" rx="13" class="bar" />
    <ellipse cx="80" cy="50" rx="24" ry="5" class="slot" />
    <g v-if="open" class="coin"><circle cx="80" cy="-60" r="17" class="gold" /><circle cx="80" cy="-60" r="10" class="rim" /></g>
    <g class="half left">
      <template v-if="wrap === 'star'"><path :d="starPath(61, 24, 22, 11.500)" class="gold" /></template>
      <template v-else-if="wrap === 'stamp'"><g transform="translate(37 0) scale(.5)"><path :d="HEART" class="pink" /></g></template>
      <template v-else-if="wrap === 'comic'"><g transform="translate(36 -2) scale(.5)"><path :d="BOLT" class="gold bold" /></g></template>
      <template v-else-if="wrap === 'night'"><g transform="translate(34 -2) scale(.5)"><path :d="MOON" class="gold bold" /></g></template>
      <template v-else><circle cx="61" cy="23" r="18" class="gold" /><path d="M52 17q3-6 9-6" class="shine" /></template>
    </g>
    <g class="half right">
      <template v-if="wrap === 'star'"><path :d="starPath(99, 24, 22, 11.500)" class="gold" /></template>
      <template v-else-if="wrap === 'stamp'"><g transform="translate(73 0) scale(.5)"><path :d="HEART" class="pink" /></g></template>
      <template v-else-if="wrap === 'comic'"><g transform="translate(74 -2) scale(.5)"><path :d="BOLT" class="gold bold" /></g></template>
      <template v-else-if="wrap === 'night'"><path :d="starPath(102, 24, 19, 10)" class="gold" /></template>
      <template v-else><circle cx="99" cy="23" r="18" class="gold" /><path d="M90 17q3-6 9-6" class="shine" /></template>
    </g>
  </svg>
</template>

<style scoped>
@layer features {
  .clasp { display: block; overflow: visible; }
  .bar { fill: var(--tint); stroke: var(--w-line); stroke-width: 4; }
  .halo { fill: var(--w-halo); stroke: var(--w-halo); stroke-width: 11; }
  .gold { fill: var(--w-seal); stroke: var(--w-line); stroke-width: 4; stroke-linejoin: round; }
  .pink { fill: var(--w-seal); stroke: var(--w-line); stroke-width: 8; stroke-linejoin: round; }
  .bold { stroke-width: 9; }
  .rim { fill: none; stroke: var(--w-seal-deep); stroke-width: 3; }
  .shine { fill: none; stroke: var(--w-halo); stroke-width: 4; stroke-linecap: round; }
  .slot { fill: var(--w-line); opacity: 0; transition: opacity 120ms; }
  .half { transform-box: view-box; transform-origin: 80px 54px; transition: rotate 240ms cubic-bezier(0.3, 1.6, 0.5, 1); }
  [data-open] .slot { opacity: 1; }
  [data-open] .left { rotate: -46deg; }
  [data-open] .right { rotate: 46deg; }
  .coin { opacity: 0; }
  @media (prefers-reduced-motion: no-preference) {
    .coin { animation: fall 460ms 170ms cubic-bezier(0.5, 0, 0.9, 0.6); }
    @keyframes fall { 0% { translate: 0 -40px; opacity: 1; } 80% { translate: 0 88px; opacity: 1; scale: 1; } 100% { translate: 0 106px; opacity: 0; } }
  }
}
</style>
