<script setup lang="ts">
import { useI18n } from '@/core/i18n'
const { t } = useI18n()
</script>

<template>
  <div data-part="loading" class="loading" role="status">
    <span class="dots" aria-hidden="true"><i /><i /><i /></span>
    <span class="label">{{ t('common.loading') }}</span>
  </div>
</template>

<style scoped>
@layer components {
  .loading { padding: var(--state-pad, 48px 20px); display: flex; flex-direction: column; align-items: center; gap: 10px; font-size: 12px; opacity: 0.85; animation: appear 0.15s 0.3s backwards; }
  /* 很快就好的不顯示，免得閃一下。 */
  @keyframes appear { from { opacity: 0; } }
  .dots { display: flex; gap: 6px; }
  .dots i { width: 7px; height: 7px; border-radius: 50%; background: var(--text); box-shadow: 0 0 8px var(--text); animation: pulse 1.2s ease-in-out infinite; }
  .dots i:nth-child(2) { animation-delay: 0.15s; }
  .dots i:nth-child(3) { animation-delay: 0.3s; }
  @keyframes pulse { 0%, 100% { opacity: 0.25; } 50% { opacity: 1; } }
  @media (prefers-reduced-motion: reduce) { .dots i { animation: none; opacity: 0.7; } }
}
</style>
