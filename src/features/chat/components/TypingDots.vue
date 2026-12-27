<script setup lang="ts">
import { useI18n } from '@/core/i18n'
defineProps<{ name: string }>()
const { t } = useI18n()
</script>

<template>
  <div class="typing" role="status" :aria-label="t('chat.typing', { name })" data-part="typing"><i /><i /><i /></div>
</template>

<style scoped>
@layer features {
  .typing { height: 1.45em; display: flex; align-items: center; gap: 5px; }
  i { width: 6px; height: 6px; border-radius: 50%; background: currentColor; opacity: 0.4; animation: blink 1.2s ease-in-out infinite; }
  i:nth-child(2) { animation-delay: 0.2s; }
  i:nth-child(3) { animation-delay: 0.4s; }
  @keyframes blink { 50% { opacity: 1; transform: translateY(-2px); } }
  @media (prefers-reduced-motion: reduce) { i { animation: none; opacity: 0.8; } }
}
</style>
