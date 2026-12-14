<script setup lang="ts">
defineProps<{ count: number; active: number }>()
</script>

<template>
  <div data-part="page-dots" class="dots" aria-hidden="true">
    <span v-for="i in count" :key="i" class="dot" :data-state="i - 1 === active ? 'on' : 'off'" />
  </div>
</template>

<style scoped>
@layer components {
  .dots { display: flex; justify-content: center; gap: 6px; }
  .dot { width: 6px; height: 6px; border-radius: 3px; background: var(--track); transition: background 0.2s ease; }
  .dot[data-state='on'] { width: 18px; background: var(--text); box-shadow: 0 0 8px var(--text); }
}
</style>
