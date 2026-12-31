<script setup lang="ts">
// 內頁上面露出來的：熊耳朵、星星、翅膀、爆炸框、月亮和雲。放在內頁後面。
import type { Wrap } from '../../types'
import { HEART, MOON, starPath, WING } from './shapes'

defineProps<{ wrap: Wrap }>()
</script>

<template>
  <svg class="top" viewBox="0 0 276 120" aria-hidden="true">
    <g v-for="layer in ['halo', 'face']" :key="layer" :class="layer">
      <template v-if="wrap === 'cloth'"><circle cx="50" cy="42" r="36" class="fur" /><circle cx="226" cy="42" r="36" class="fur" /><path v-if="layer === 'face'" d="M32 48a20 20 0 0 1 37-9L41 62q-8-5-9-14zM244 48a20 20 0 0 0-37-9l28 23q8-5 9-14z" class="ear inner" /></template>
      <template v-else-if="wrap === 'star'"><path :d="starPath(138, 26, 58, 31)" class="ear" /><path :d="starPath(46, 28, 20, 10.500, 5, -110)" class="ear" /><path :d="starPath(230, 28, 20, 10.500, 5, -70)" class="ear" /></template>
      <g v-else-if="wrap === 'stamp'" transform="translate(58 -58) scale(1.600)">
        <path :d="WING" class="wing" /><path :d="WING" transform="matrix(-1 0 0 1 100 0)" class="wing" /><path v-if="layer === 'face'" d="M12 38q8 2 14 6M11 49q7 2 13 2M88 38q-8 2-14 6M89 49q-7 2-13 2" class="feather" /><path :d="HEART" class="heart" />
      </g>
      <template v-else-if="wrap === 'comic'"><path :d="starPath(138, 46, 84, 56, 16, -84)" class="ear" /></template>
      <template v-else><g transform="translate(98 -40) scale(.86)"><path :d="MOON" class="ear" /></g><path :d="starPath(36, 22, 17, 7.500, 4)" class="ear" /><path :d="starPath(240, 16, 20, 9, 4)" class="ear" /><path :d="starPath(206, -4, 11, 5, 4)" class="ear" /></template>
    </g>
  </svg>
</template>

<style scoped>
@layer features {
  .top { display: block; width: 100%; overflow: visible; }
  path, circle { stroke: var(--w-line); stroke-width: 4; stroke-linejoin: round; paint-order: stroke; }
  .fur { fill: var(--tint-page); }
  .ear { fill: var(--w-ear); }
  .face :is(.ear, .fur) { stroke-width: 9; }
  .face .inner { stroke-width: 7; }
  .wing { fill: var(--w-ear); }
  .heart { fill: var(--w-seal); }
  .face :is(.wing, .heart) { stroke-width: 6; }
  .feather { fill: none; stroke-width: 2.500; stroke-linecap: round; }
  .halo :is(path, circle) { fill: var(--w-halo); stroke: var(--w-halo); stroke-width: 16; }
  .halo g :is(path, circle) { stroke-width: 11; }
}
</style>
