<script setup lang="ts">
// 包好的禮物盒。包裝紙照編號固定一種；蓋子和蝴蝶結是分開的，拆的時候才能飛起來。顏色在 tokens-packet.css。
import { computed } from 'vue'
import { hashOf } from '@/core/scenes'

const props = withDefaults(defineProps<{ id: string; size?: number; open?: boolean }>(), { size: 72 })
const WRAPS = ['rose', 'lilac', 'sky', 'mint']
const wrap = computed(() => WRAPS[hashOf(props.id) % WRAPS.length])
const DOTS = [[50, 116], [68, 150], [54, 166], [134, 118], [150, 146], [132, 164], [70, 120], [150, 168]]
</script>

<template>
  <svg class="box" viewBox="0 0 200 200" :width="size" :height="size" :data-wrap="wrap" :data-open="open || undefined" aria-hidden="true">
    <g class="base">
      <rect x="36" y="88" width="128" height="94" rx="10" class="body" />
      <circle v-for="([x, y], i) in DOTS" :key="i" :cx="x" :cy="y" r="4" class="dot" />
      <rect x="87" y="88" width="26" height="94" class="band" />
      <path d="M36 98h128v12H36z" class="shade" />
      <rect x="36" y="88" width="128" height="94" rx="10" class="line" />
    </g>
    <g class="lid">
      <rect x="26" y="64" width="148" height="34" rx="9" class="cap" />
      <rect x="85" y="64" width="30" height="34" class="band" />
      <path d="M36 72h34" class="shine" />
      <rect x="26" y="64" width="148" height="34" rx="9" class="line" />
      <path d="M98 62C70 62 44 52 48 34c4-16 40-10 50 24zM102 62c28 0 54-10 50-28-4-16-40-10-50 24z" class="bow" />
      <path d="M62 38c8 2 18 8 26 17M138 38c-8 2-18 8-26 17" class="line thin" />
      <rect x="88" y="47" width="24" height="22" rx="8" class="bow" />
    </g>
  </svg>
</template>

<style scoped>
@layer features {
  .box { display: block; overflow: visible; }
  .body { fill: var(--box-body); }
  .cap { fill: var(--box-lid); }
  .band { fill: var(--box-band); }
  .bow { fill: var(--box-bow); stroke: var(--box-line); stroke-width: 5; stroke-linejoin: round; }
  .dot { fill: var(--box-light); }
  .shade { fill: var(--box-line); opacity: 0.12; }
  .shine { fill: none; stroke: var(--box-light); stroke-width: 6; stroke-linecap: round; }
  .line { fill: none; stroke: var(--box-line); stroke-width: 5; stroke-linecap: round; stroke-linejoin: round; }
  .thin { stroke-width: 3.500; }
  .lid { transform-box: fill-box; transform-origin: 80% 100%; }
  [data-open] .lid { translate: 46px -120px; rotate: 38deg; opacity: 0; transition: translate 620ms cubic-bezier(0.2, 0.9, 0.3, 1), rotate 620ms ease-out, opacity 260ms 340ms; }
}
</style>
