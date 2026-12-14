<script setup lang="ts">
defineProps<{ title?: string; note?: string }>()
</script>

<template>
  <section class="group" data-part="settings-group">
    <h2 v-if="title" class="title">{{ title }}</h2>
    <div class="card"><slot /></div>
    <p v-if="note" class="note">{{ note }}</p>
  </section>
</template>

<style scoped>
@layer components {
  .group { margin-bottom: 20px; }
  .title { margin: 0 6px 8px; font-size: 12px; font-weight: var(--weight-regular); letter-spacing: 2px; opacity: 0.85; }
  .card {
    border: 1px solid var(--glass-border); border-radius: 24px; background: color-mix(in srgb, var(--glass-bg) 55%, #1e427059); box-shadow: var(--glass-shadow);
    backdrop-filter: var(--glass-blur); -webkit-backdrop-filter: var(--glass-blur); overflow: hidden;
  }
  .note { margin: 8px 8px 0; font-size: 11px; line-height: 1.6; opacity: 0.75; }
}
</style>
