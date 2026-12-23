<script setup lang="ts">
import './settings/tokens.css'
import './settings/settings.css'

defineProps<{ title?: string; note?: string }>()
</script>

<template>
  <section class="group" data-part="settings-group">
    <h2 v-if="title" class="title">{{ title }}</h2>
    <div class="content"><slot /></div>
    <p v-if="note" class="note">{{ note }}</p>
  </section>
</template>

<style scoped>
@layer components {
  .group {
    container-type: inline-size; color: var(--settings-text); background: var(--settings-surface);
    border: 1px solid var(--settings-border); border-radius: var(--radius-card); box-shadow: var(--settings-shadow);
    padding: 6px 0; overflow: hidden;
  }
  .title { display: flex; align-items: center; gap: 9px; margin: 11px var(--row-pad) 4px; font-size: 17px; font-weight: 600; }
  .title::before { content: ''; width: 12px; height: 16px; background: var(--settings-primary); clip-path: polygon(50% 0, 66% 34%, 100% 50%, 66% 66%, 50% 100%, 34% 66%, 0 50%, 34% 34%); }
  .note { margin: 6px var(--row-pad) 12px; font-size: 13px; line-height: 1.6; color: var(--settings-muted); }
}
</style>
