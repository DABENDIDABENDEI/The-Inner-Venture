<script setup lang="ts">
// 標籤：點擊拆開、待收款、已領取、已退回。
import { useI18n } from '@/core/i18n'
import type { State } from '../logic/state'

defineProps<{ state: State; big?: boolean }>()
const { t } = useI18n()
</script>

<template>
  <span class="tag" data-part="deal-state" :data-tone="state.tone" :data-big="big || undefined">
    <svg v-if="state.tone === 'ok'" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" /><path d="m7 12.500 3.500 3.500L17.500 9" /></svg>{{ t(`wallet.state.${state.key}`, state.args ?? {}) }}
  </span>
</template>

<style scoped>
@layer features {
  .tag { --c: var(--tint-act); max-width: 100%; height: 30px; display: inline-flex; align-items: center; justify-content: center; gap: 5px; padding: 0 13px; border: 2px solid var(--c); border-radius: 15px; background: var(--ground-tag, var(--w-paper)); color: var(--c); font: 700 14px/1 var(--font-round); white-space: nowrap; }
  [data-tone='act'] { background: var(--c); color: var(--w-act-ink); box-shadow: inset 0 -3px 0 rgb(var(--shadow-rgb) / 0.16); }
  [data-tone='ok'] { --c: var(--w-ok); padding-inline-start: 7px; }
  [data-tone='off'] { --c: var(--w-off); }
  [data-big] { height: 38px; padding-inline: 18px; border-radius: 19px; font-size: 17px; }
  [data-big][data-tone='ok'] { padding-inline-start: 9px; }
  svg { width: 1.300em; height: 1.300em; flex: none; }
  circle { fill: var(--c); }
  path { fill: none; stroke: var(--w-paper); stroke-width: 2.800; stroke-linecap: round; stroke-linejoin: round; }
}
</style>
