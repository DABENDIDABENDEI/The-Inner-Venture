<script setup lang="ts">
// 展開後的 App 關聯開關（他會知道／他可以做）。
import type { ChatLink } from '@/core/links'
import { ToggleSwitch } from '@/ui'

defineProps<{ items: ChatLink[] }>()
defineEmits<{ toggle: [key: string, on: boolean] }>()
</script>

<template>
  <div class="sub">
    <div v-for="l in items" :key="l.key" class="row" :data-link="l.key">
      <span class="text">{{ l.label }}<small>{{ l.app }}</small></span>
      <ToggleSwitch :model-value="l.on" :label="l.label" @update:model-value="$emit('toggle', l.key, $event)" />
    </div>
  </div>
</template>

<style scoped>
@layer features {
  .sub { padding: 0 12px 8px 58px; }
  .row { min-height: 48px; display: flex; align-items: center; justify-content: space-between; gap: 12px; }
  .text { min-width: 0; font-size: 13.5px; line-height: 1.4; }
  small { display: block; font-size: 11.5px; color: var(--text-soft); }
}
</style>
