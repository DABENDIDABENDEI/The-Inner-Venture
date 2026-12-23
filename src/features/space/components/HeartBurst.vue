<script setup lang="ts">
// 點兩下時跳出來的大愛心。
import { Icon } from '@/ui'

defineProps<{ n: number }>()
</script>

<template>
  <span v-if="n" :key="n" class="burst" aria-hidden="true"><Icon name="heart" :size="96" /></span>
</template>

<style scoped>
@layer features {
  .burst { position: absolute; inset: 0; z-index: 2; display: grid; place-items: center; color: var(--accent); pointer-events: none; animation: burst 0.8s ease-out forwards; filter: drop-shadow(0 4px 14px rgb(var(--well-rgb) / 0.5)); }
  .burst :deep(svg) { fill: currentColor; }
  @keyframes burst { 0% { opacity: 0; transform: scale(0.3) rotate(-12deg); } 25% { opacity: 1; transform: scale(1.15) rotate(-6deg); } 45%, 70% { opacity: 1; transform: scale(1) rotate(-6deg); } 100% { opacity: 0; transform: scale(1.05) translateY(-18px) rotate(-6deg); } }
  @media (prefers-reduced-motion: reduce) { .burst { display: none; } }
}
</style>
