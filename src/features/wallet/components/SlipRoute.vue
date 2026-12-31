<script setup lang="ts">
// 誰轉給誰：兩個頭像，中間一個箭頭。
import { AvatarBlob } from '@/ui'
import type { Face } from '../composables/useWallet'

withDefaults(defineProps<{ from: Face; to: Face; size?: number }>(), { size: 64 })
</script>

<template>
  <div class="route">
    <span class="side"><AvatarBlob class="face" :seed="from.seed" :asset-id="from.avatarId" :size="size" shape="round" /><span>{{ from.name }}</span></span>
    <svg viewBox="0 0 80 50" aria-hidden="true" :style="{ height: `${size}px` }"><path d="M8 19h36V9q0-5 4-2l25 16q3 2 0 4L48 43q-4 3-4-2V31H8q-4 0-4-4v-4q0-4 4-4z" /></svg>
    <span class="side"><AvatarBlob class="face" :seed="to.seed" :asset-id="to.avatarId" :size="size" shape="round" /><span>{{ to.name }}</span></span>
  </div>
</template>

<style scoped>
@layer features {
  .route { width: 100%; display: grid; grid-template-columns: minmax(0, 1fr) 58px minmax(0, 1fr); align-items: start; justify-items: center; }
  .side { width: 100%; min-width: 0; display: grid; justify-items: center; gap: 6px; font-size: 14.500px; line-height: 1.3; }
  .face { border: 0; box-shadow: 0 0 0 2.500px var(--w-line); }
  .side > span:last-child { max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  svg { width: 54px; overflow: visible; }
  path { fill: color-mix(in srgb, var(--tint-act) 82%, var(--w-halo)); stroke: var(--w-line); stroke-width: 4; stroke-linejoin: round; paint-order: stroke; }
  @media (prefers-reduced-motion: no-preference) { path { animation: go 2.200s ease-in-out infinite; } @keyframes go { 50% { translate: 4px 0; } } }
}
</style>
