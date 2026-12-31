<script setup lang="ts">
// SVG 裡用的布紋：布的織線、圓點、斜紋、網點、星點。疊在底色上面，用 fill="url(#id)"。
import type { Wrap } from '../../types'

defineProps<{ id: string; wrap: Wrap; scale?: number }>()
const SIZE: Record<Wrap, [number, number]> = { cloth: [4, 4], star: [16, 16], stamp: [12, 12], comic: [7, 7], night: [30, 26] }
</script>

<template>
  <pattern :id="id" :width="SIZE[wrap][0]" :height="SIZE[wrap][1]" patternUnits="userSpaceOnUse" :patternTransform="`scale(${scale ?? 1})`">
    <template v-if="wrap === 'cloth'"><path d="M0 .6h4" class="lit" /><path d="M.6 0v4" class="dim" /></template>
    <circle v-else-if="wrap === 'star'" cx="5" cy="5" r="2" class="dot" />
    <path v-else-if="wrap === 'stamp'" d="M-3 3 3-3M0 12 12 0M9 15l6-6" class="lit" />
    <circle v-else-if="wrap === 'comic'" cx="3.500" cy="3.500" r="1.500" class="ink" />
    <template v-else><circle cx="6" cy="7" r="1.200" class="spark" /><circle cx="21" cy="19" r="0.900" class="spark" /></template>
  </pattern>
</template>

<style scoped>
@layer features {
  .lit { fill: none; stroke: var(--w-halo); stroke-width: 1; opacity: 0.16; }
  .dim { fill: none; stroke: var(--w-line); stroke-width: 1; opacity: 0.09; }
  .dot { fill: var(--w-halo); opacity: 0.36; }
  .ink { fill: var(--w-line); opacity: 0.2; }
  .spark { fill: var(--w-seal-dot); opacity: 0.8; }
}
</style>
