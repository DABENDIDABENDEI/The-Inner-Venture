<script setup lang="ts">
// 正在輸入的三個點，放在氣泡裡。
defineProps<{ label: string }>()
</script>

<template>
  <div class="typing" role="status" :aria-label="label" data-part="typing"><i /><i /><i /></div>
</template>

<style scoped>
@layer components {
  .typing { height: 1.45em; display: flex; align-items: center; gap: 5px; }
  i { width: 6px; height: 6px; border-radius: 50%; background: currentColor; opacity: 0.4; animation: blink 1.2s ease-in-out infinite; }
  i:nth-child(2) { animation-delay: 0.2s; }
  i:nth-child(3) { animation-delay: 0.4s; }
  @keyframes blink { 50% { opacity: 1; transform: translateY(-2px); } }
  @media (prefers-reduced-motion: reduce) { i { animation: none; opacity: 0.8; } }
}
</style>
