<script setup lang="ts">
defineProps<{ title: string }>()
</script>

<template>
  <div class="ph"><span class="t">{{ title }}</span></div>
</template>

<style scoped>
@layer components {
  .ph { display: flex; align-items: baseline; justify-content: space-between; }
  .t { font-size: 14px; font-weight: var(--weight-medium); }
}
</style>
