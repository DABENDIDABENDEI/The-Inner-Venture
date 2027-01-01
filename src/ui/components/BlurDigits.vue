<script setup lang="ts">
// 墊在大字後面的模糊數字（現在幾點、哪一年），只是襯底，不會被唸出來。大小用 --digits-size 改，位置由外面放。
defineProps<{ text: string }>()
</script>

<template>
  <span :key="text" class="digits" aria-hidden="true">{{ text }}</span>
</template>

<style scoped>
@layer components {
  .digits {
    position: absolute; z-index: -1; font-size: var(--digits-size, 72px); font-weight: var(--weight-thin); line-height: 1; letter-spacing: -0.03em; white-space: nowrap;
    color: var(--digits); filter: blur(3px); transform: skewX(-6deg); text-shadow: none; pointer-events: none;
  }
  @media (prefers-reduced-motion: no-preference) {
    .digits { animation: appear 1.1s ease-out backwards; }
    @keyframes appear { from { opacity: 0; scale: 1.06; } }
  }
}
</style>
