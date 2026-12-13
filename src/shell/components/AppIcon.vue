<script setup lang="ts">
import { Icon, type IconName } from '@/ui'

defineProps<{ label: string; icon: string; to: object; appId: string }>()
</script>

<template>
  <RouterLink :to="to" class="app" data-part="app-icon" :data-app="appId">
    <span class="tile"><Icon :name="icon as IconName" /></span>
    <span data-part="app-label" class="label">{{ label }}</span>
  </RouterLink>
</template>

<style scoped>
@layer components {
  .app { display: flex; flex-direction: column; align-items: center; gap: 6px; color: inherit; text-decoration: none; font-size: 11px; font-weight: var(--weight-regular); line-height: 1.5; }
  .tile {
    width: 56px; height: 56px; border-radius: var(--radius-icon); display: flex; align-items: center; justify-content: center;
    border: 1px solid var(--glass-border); background: var(--icon-bg); box-shadow: var(--icon-shadow);
    backdrop-filter: blur(14px); -webkit-backdrop-filter: blur(14px); transition: transform 0.15s ease;
  }
  .app:active .tile { transform: scale(0.94); }
  .label { max-width: 76px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
}
</style>
