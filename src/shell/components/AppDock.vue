<script setup lang="ts">
import { useI18n } from '@/core/i18n'
import DockItem from './DockItem.vue'
import type { ResolvedItem } from '../composables/useHomeItems'

defineProps<{ items: ResolvedItem[]; editing?: boolean; selected?: string | null }>()
defineEmits<{ pick: [key: string] }>()
const { t } = useI18n()
</script>

<template>
  <nav data-part="dock" class="dock" :aria-label="t('shell.home.dock')">
    <template v-for="item in items" :key="item.key">
      <DockItem v-if="item.kind === 'app'" :app="item" :editing="editing" :selected="selected === item.key" @pick="$emit('pick', item.key)" />
    </template>
  </nav>
</template>

<style scoped>
@layer components {
  .dock {
    height: 72px; padding: 0 12px; display: flex; align-items: center; justify-content: space-around;
    border: 1px solid var(--glass-border); border-radius: var(--radius-dock); background: var(--glass-bg); box-shadow: var(--glass-shadow);
    backdrop-filter: blur(24px) saturate(160%); -webkit-backdrop-filter: blur(24px) saturate(160%);
  }
}
</style>
