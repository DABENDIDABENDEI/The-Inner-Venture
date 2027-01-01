<script setup lang="ts">
// 「誰正在寫」加三個跳動的點。
import { useI18n, joined } from '@/core/i18n'

defineProps<{ names: string[] }>()
const { t } = useI18n()
</script>

<template>
  <p v-if="names.length" class="typing" role="status">{{ t('space.replying', { name: joined(names) }) }}<span class="dots" aria-hidden="true"><i /><i /><i /></span></p>
</template>

<style scoped>
@layer features {
  .typing { display: flex; align-items: center; gap: 8px; font-size: 12px; opacity: 0.8; }
  .dots { display: flex; gap: 3px; }
  i { width: 4px; height: 4px; border-radius: 50%; background: currentColor; animation: hop 1.2s infinite; }
  i:nth-child(2) { animation-delay: 0.15s; }
  i:nth-child(3) { animation-delay: 0.3s; }
  @keyframes hop { 0%, 60%, 100% { transform: none; opacity: 0.5; } 30% { transform: translateY(-3px); opacity: 1; } }
  @media (prefers-reduced-motion: reduce) { i { animation: none; } }
}
</style>
