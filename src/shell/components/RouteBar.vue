<script setup lang="ts">
// 換頁還在下載時，畫面最上面的一條進度。
import { useI18n } from '@/core/i18n'
import { useRouteWait } from '../composables/useRouteWait'

const { t } = useI18n()
const waiting = useRouteWait()
</script>

<template>
  <div v-if="waiting" class="bar" data-part="route-wait" role="progressbar" :aria-label="t('common.loading')"><i /></div>
</template>

<style scoped>
@layer components {
  .bar { position: absolute; inset: var(--safe-top, 0) 0 auto; z-index: 45; height: 3px; overflow: hidden; background: var(--ghost-bg); pointer-events: none; }
  i { display: block; width: 40%; height: 100%; border-radius: 3px; background: var(--accent); animation: run 1.1s ease-in-out infinite; }
  @keyframes run { from { translate: -100%; } to { translate: 250%; } }
  @media (prefers-reduced-motion: reduce) { i { width: 100%; opacity: 0.6; animation: none; } }
}
</style>
