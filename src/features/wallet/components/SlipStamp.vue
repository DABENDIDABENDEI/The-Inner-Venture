<script setup lang="ts">
// 蓋在轉帳單上的章。fresh：剛蓋下去，從上面落下來。
import { computed } from 'vue'
import { useI18n } from '@/core/i18n'
import { stampOf } from '../logic/slip'
import type { Deal } from '../types'

const props = defineProps<{ deal: Deal; size: number; fresh?: boolean }>()
const { t } = useI18n()
const words = computed(() => t(stampOf(props.deal)))
const day = computed(() => {
  const d = new Date(props.deal.endAt ?? props.deal.at)
  return [d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, '0')).join('.')
})
</script>

<template>
  <span class="stamp" data-part="stamp" :data-state="deal.state ?? 'open'" :data-fresh="fresh || undefined" :style="{ '--s': `${size / 64}px` }">
    <i /><b>{{ words }}</b><small v-if="deal.state" aria-hidden="true">{{ day }}</small>
  </span>
</template>

<style scoped>
@layer features {
  .stamp { position: relative; width: calc(64 * var(--s)); height: calc(64 * var(--s)); flex: none; display: grid; place-content: center; justify-items: center; gap: calc(1 * var(--s)); border: calc(2.200 * var(--s)) solid currentColor; border-radius: 50%; color: var(--slip-stamp); rotate: -14deg; mix-blend-mode: multiply; }
  i { position: absolute; inset: calc(3 * var(--s)); border: calc(0.900 * var(--s)) solid currentColor; border-radius: 50%; }
  b { font-size: calc(14 * var(--s)); font-weight: 600; line-height: 1.2; letter-spacing: 0.04em; white-space: nowrap; }
  small { font-size: calc(9.500 * var(--s)); line-height: 1; font-variant-numeric: tabular-nums; letter-spacing: 0.06em; }
  [data-state='open'] { rotate: none; border-style: dashed; border-width: calc(1.400 * var(--s)); color: var(--slip-soft); }
  [data-state='open'] i { display: none; }
  [data-state='open'] b { font-weight: 500; }
  [data-state='back'], [data-state='late'] { color: var(--slip-void); }
  @media (prefers-reduced-motion: no-preference) {
    [data-fresh] { animation: thunk 300ms cubic-bezier(0.5, 0, 0.9, 0.6); }
    @keyframes thunk { from { scale: 2.800; opacity: 0; rotate: -34deg; } 60% { opacity: 0.7; } to { scale: 1; opacity: 1; } }
  }
}
</style>
