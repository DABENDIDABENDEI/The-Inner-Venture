<script setup lang="ts">
import { useI18n } from '@/core/i18n'
import AppIcon from './AppIcon.vue'
import WidgetSlot from './WidgetSlot.vue'
import type { ResolvedItem } from '../composables/useHomeItems'

defineProps<{ items: ResolvedItem[] }>()
const { t } = useI18n()
</script>

<template>
  <div class="grid">
    <template v-for="item in items" :key="item.key">
      <WidgetSlot v-if="item.kind === 'widget'" :feature="item.feature" :widget="item.widget" />
      <AppIcon v-else :label="t(item.label)" :icon="item.icon" :to="item.to" :app-id="item.key" />
    </template>
  </div>
</template>

<style scoped>
@layer components {
  .grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 14px 12px; align-content: start; }
}
</style>
