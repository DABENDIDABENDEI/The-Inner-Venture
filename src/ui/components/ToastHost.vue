<script setup lang="ts">
import { toasts } from '../toast'
</script>

<template>
  <div class="host" data-part="toast-host" aria-live="polite">
    <TransitionGroup name="toast">
      <div v-for="item in toasts" :key="item.id" data-part="toast" :data-state="item.tone" class="toast">{{ item.text }}</div>
    </TransitionGroup>
  </div>
</template>

<style scoped>
@layer components {
  .host { position: fixed; z-index: 80; left: 0; right: 0; top: calc(56px + var(--safe-top)); display: flex; flex-direction: column; align-items: center; gap: 8px; pointer-events: none; }
  .toast {
    max-width: 86%; padding: 10px 18px; border-radius: 20px; font-size: 13px; line-height: 1.5;
    border: 1px solid var(--glass-border); background: var(--glass-solid); box-shadow: var(--glass-shadow);
  }
  .toast[data-state='error'] { border-color: var(--danger); }
  .toast-enter-active, .toast-leave-active { transition: opacity 0.2s ease, transform 0.2s ease; }
  .toast-enter-from, .toast-leave-to { opacity: 0; transform: translateY(-8px); }
}
</style>
