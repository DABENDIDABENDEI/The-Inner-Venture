<script setup lang="ts">
defineProps<{ title: string; whisper: string }>()
</script>

<template>
  <div class="ph"><span class="t">{{ title }}</span><span class="serif w">{{ whisper }}</span></div>
</template>

<style scoped>
@layer components {
  .ph { display: flex; align-items: baseline; justify-content: space-between; }
  .t { font-size: 14px; letter-spacing: 2px; }
  .w { font-size: 14px; opacity: 0.75; }
}
</style>
