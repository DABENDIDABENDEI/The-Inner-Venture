<script setup lang="ts">
// 沿著邊緣的縫線（每款包裝不一樣）。父層要 position: relative；gap 是離邊多遠，圓角跟著 --r。
withDefaults(defineProps<{ gap?: number }>(), { gap: 6 })
</script>

<template>
  <svg class="edge" :style="{ '--gap': `${gap}px` }" aria-hidden="true">
    <rect width="100%" height="100%" rx="12" /><rect width="100%" height="100%" rx="12" class="two" />
  </svg>
</template>

<style scoped>
@layer features {
  .edge { position: absolute; inset: var(--gap); width: calc(100% - var(--gap) * 2); height: calc(100% - var(--gap) * 2); overflow: visible; pointer-events: none; }
  rect { rx: max(1px, calc(var(--r, var(--w-r)) - var(--gap))); fill: none; stroke: var(--seam, var(--w-stitch)); stroke-width: calc(var(--w-edge-size) * 1px); stroke-dasharray: var(--w-edge-dash); stroke-linecap: var(--w-edge-cap); }
  .two { stroke: var(--w-edge-two); stroke-dashoffset: 17; }
}
</style>
