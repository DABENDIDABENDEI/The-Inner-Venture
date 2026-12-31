<script setup lang="ts">
// 小紅包：聊天卡片、包裝縮圖、錢包和桌面都用這張。open：蓋子翻開，露出裡面的卡片。
import { computed, useId } from 'vue'
import type { Wrap } from '../../types'
import ClothFill from './ClothFill.vue'
import SealArt from './SealArt.vue'
import { POUCH } from './shapes'

const props = defineProps<{ wrap: Wrap; open?: boolean }>()
const weave = `w${useId()}`
const p = computed(() => POUCH[props.wrap])
</script>

<template>
  <svg class="pouch" viewBox="0 0 120 120" :data-wrap="wrap" data-tint="red" aria-hidden="true">
    <defs><ClothFill :id="weave" :wrap="wrap" /></defs>
    <g :transform="`rotate(${p.turn} 60 60)`">
      <path v-if="wrap === 'comic'" :d="p.body" class="cast" transform="translate(5 6)" />
      <template v-if="open">
        <path :d="p.body" class="back" /><path :d="p.card" class="card" /><path d="M46 24h28M50 34h20" class="words" />
        <path :d="p.front" class="body" /><path :d="p.front" :fill="`url(#${weave})`" /><path :d="p.front" class="line" />
      </template>
      <template v-else>
        <path :d="p.body" class="body" /><path :d="p.body" :fill="`url(#${weave})`" /><path :d="p.body" class="line" />
        <path :d="p.flap" class="flap" /><path :d="p.flap" :fill="`url(#${weave})`" /><path :d="p.flap" class="line" />
        <path v-if="p.seams[1]" :d="p.seams[1]" class="seam" />
      </template>
      <path v-if="p.seams[0]" :d="p.seams[0]" class="seam" /><path v-if="wrap === 'stamp'" :d="p.seams[0]" class="seam two" />
      <g :transform="`translate(${p.seal.x - p.seal.size / 2} ${p.seal.y - p.seal.size / 2 + (open ? 14 : 0)}) scale(${p.seal.size / 100})`"><SealArt :wrap="wrap" /></g>
    </g>
  </svg>
</template>

<style scoped>
@layer features {
  .pouch { display: block; overflow: visible; }
  .body { fill: var(--tint); }
  .flap { fill: color-mix(in srgb, var(--tint) 86%, var(--w-halo)); }
  .back { fill: var(--tint-deep); stroke: var(--w-line); stroke-width: 4; stroke-linejoin: round; }
  .card { fill: var(--tint-page); stroke: var(--w-line); stroke-width: 4; stroke-linejoin: round; }
  .words { fill: none; stroke: var(--w-mark-two); stroke-width: 4; stroke-linecap: round; }
  .line { fill: none; stroke: var(--w-line); stroke-width: 4.500; stroke-linejoin: round; }
  .cast { fill: var(--w-line); }
  .seam { fill: none; stroke: var(--w-thread); stroke-width: calc(var(--w-edge-size) * 1.2px); stroke-dasharray: var(--w-edge-dash); stroke-linecap: var(--w-edge-cap); stroke-linejoin: round; }
  .two { stroke: var(--w-edge-two); stroke-dashoffset: 17; }
}
</style>
