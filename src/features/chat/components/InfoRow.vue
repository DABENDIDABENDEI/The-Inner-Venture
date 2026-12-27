<script setup lang="ts">
import { Icon, type IconName } from '@/ui'

defineProps<{ icon: IconName; label: string; value?: string; preview?: string }>()
</script>

<template>
  <button type="button" class="row">
    <Icon :name="icon" :size="19" />
    <span class="label">{{ label }}<small v-if="preview">{{ preview }}</small></span>
    <span v-if="value" class="value">{{ value }}</span>
    <Icon name="forward" :size="17" class="arrow" />
  </button>
</template>

<style scoped>
@layer features {
  .row { width: 100%; display: flex; align-items: flex-start; min-height: 53px; padding: 13px 0; gap: 11px; font-size: 16px; line-height: 26px; text-align: start; }
  .row + .row { position: relative; }
  .row + .row::before { content: ''; position: absolute; top: 0; left: 30px; right: 0; height: 1px; background: var(--hairline); }
  svg:first-child { color: var(--accent); }
  svg { flex: none; margin-top: 3px; }
  .label { flex: 1; min-width: 0; overflow-wrap: anywhere; }
  small, .value, .arrow { color: var(--text-soft); }
  .arrow { margin: 5px 0 0 -6px; }
  .value { font-size: 15px; max-width: 46%; overflow-wrap: anywhere; }
  small { display: block; font-size: 14px; line-height: 22px; margin-top: 3px; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
  .row:active { opacity: 0.7; }
}
</style>
