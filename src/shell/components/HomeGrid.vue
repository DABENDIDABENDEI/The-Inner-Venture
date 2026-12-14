<script setup lang="ts">
import { useI18n } from '@/core/i18n'
import AppIcon from './AppIcon.vue'
import WidgetSlot from './WidgetSlot.vue'
import type { ResolvedItem } from '../composables/useHomeItems'

defineProps<{ items: ResolvedItem[]; editing?: boolean; selected?: string | null; dragging?: string | null }>()
defineEmits<{ pick: [key: string]; remove: [key: string] }>()
const { t } = useI18n()
</script>

<template>
  <div class="grid" data-part="home-grid">
    <template v-for="(item, i) in items" :key="item.key">
      <WidgetSlot
        v-if="item.kind === 'widget'" :feature="item.feature" :widget="item.widget" :size="item.size" :sizes="item.sizes" :item-key="item.key" :index="i" :data-dragging="dragging === item.key || undefined"
        :editing="editing" :selected="selected === item.key" @pick="$emit('pick', item.key)" @remove="$emit('remove', item.key)"
      />
      <AppIcon
        v-else :label="t(item.label)" :icon="item.icon" :to="item.to" :app-id="item.key" :index="i" :data-dragging="dragging === item.key || undefined"
        :editing="editing" :selected="selected === item.key" @pick="$emit('pick', item.key)" @remove="$emit('remove', item.key)"
      />
    </template>
  </div>
</template>

<style scoped>
@layer components {
  .grid { display: grid; grid-template-columns: repeat(var(--home-cols, 4), minmax(0, 1fr)); gap: 14px var(--home-gap, 12px); align-content: start; }
}
</style>
