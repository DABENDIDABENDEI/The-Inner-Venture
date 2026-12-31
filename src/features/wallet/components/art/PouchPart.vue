<script setup lang="ts">
// 拆開場景的大紅包：front 前面的口袋、flap 蓋子、back 白邊和影子。寬度照父層，比例固定。
import { computed, useId } from 'vue'
import type { Wrap } from '../../types'
import ClothFill from './ClothFill.vue'
import { BIG } from './shapes'

const props = defineProps<{ wrap: Wrap; part: 'front' | 'flap' | 'back' }>()
const weave = `b${useId()}`
const p = computed(() => BIG[props.wrap])
const box = computed(() => (props.part === 'flap' ? '0 -90 300 220' : '0 0 300 210'))
const seam = computed(() => p.value.seams[props.part === 'flap' ? 1 : 0])
</script>

<template>
  <svg class="part" :viewBox="box" :data-part-of="part" aria-hidden="true">
    <template v-if="part === 'back'"><path :d="p.front" class="cast" transform="translate(5 9)" /><path :d="p.front" class="halo" /></template>
    <template v-else>
      <defs><ClothFill :id="weave" :wrap="wrap" :scale="1.200" /></defs>
      <path :d="part === 'flap' ? p.flap : p.front" class="cloth" /><path :d="part === 'flap' ? p.flap : p.front" :fill="`url(#${weave})`" class="rim" />
      <path v-if="seam" :d="seam" class="seam" /><path v-if="seam && wrap === 'stamp'" :d="seam" class="seam two" />
    </template>
  </svg>
</template>

<style scoped>
@layer features {
  .part { display: block; width: 100%; overflow: visible; }
  .cloth { fill: var(--tint); }
  [data-part-of='flap'] .cloth { fill: color-mix(in srgb, var(--tint) 88%, var(--w-halo)); }
  .rim { stroke: var(--w-line); stroke-width: 4; stroke-linejoin: round; }
  .halo { fill: var(--w-halo); stroke: var(--w-halo); stroke-width: 13; stroke-linejoin: round; }
  .cast { fill: var(--w-cast); stroke: var(--w-cast); stroke-width: 12; stroke-linejoin: round; }
  .seam { fill: none; stroke: var(--w-thread); stroke-width: calc(var(--w-edge-size) * 1.500px); stroke-dasharray: var(--w-edge-dash); stroke-linecap: var(--w-edge-cap); stroke-linejoin: round; }
  .two { stroke: var(--w-edge-two); stroke-dashoffset: 17; }
}
</style>
