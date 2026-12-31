<script setup lang="ts">
// 標題旁邊的三撇。side：往哪一邊散開；up：卡片左上角那種往上的。
defineProps<{ side?: 'left' | 'right'; up?: boolean; two?: boolean }>()
</script>

<template>
  <svg class="ticks" :data-side="side ?? 'left'" :data-two="two || undefined" :viewBox="up ? '0 0 36 30' : '0 0 26 26'" aria-hidden="true">
    <path v-if="up" d="M5 19l5 6M15 7l4 11M29 4v11" /><path v-else d="M5 5l13 5M4 19l13-2" />
  </svg>
</template>

<style scoped>
@layer features {
  .ticks { flex: none; display: block; width: 24px; height: 24px; overflow: visible; }
  .ticks[data-side='right'] { scale: -1 1; }
  path { fill: none; stroke: var(--w-mark); stroke-width: 5; stroke-linecap: round; }
  [data-two] path { stroke: var(--w-mark-two); }
}
</style>
