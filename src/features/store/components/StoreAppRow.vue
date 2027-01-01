<script setup lang="ts">
// 一個應用：圖示、名字、一句話；右邊是「打開」和開關。點整列看詳情。
import { useI18n, joined } from '@/core/i18n'
import { featureRoute } from '@/core/feature'
import { ToggleSwitch } from '@/ui'
import AppTile from './AppTile.vue'
import type { CatalogApp } from '../composables/useCatalog'

defineProps<{ app: CatalogApp }>()
const emit = defineEmits<{ toggle: [id: string, on: boolean] }>()
const { t } = useI18n()
</script>

<template>
  <div class="row" data-part="list-row" :data-state="app.on ? 'on' : 'off'">
    <RouterLink :to="featureRoute('store', 'item', { id: app.id })" class="main">
      <AppTile :icon="app.icon" :size="48" />
      <span class="text">
        <span class="name">{{ app.name }}</span>
        <span class="blurb">{{ app.needs.length ? t('store.needsFirst', { deps: joined(app.needs) }) : app.blurb }}</span>
      </span>
    </RouterLink>
    <RouterLink v-if="app.on" :to="featureRoute(app.id)" class="open">{{ t('store.open') }}</RouterLink>
    <ToggleSwitch :model-value="app.on" :label="app.name" @update:model-value="emit('toggle', app.id, $event)" />
  </div>
</template>

<style scoped>
@layer features {
  .row { display: flex; align-items: center; gap: 12px; padding: 13px 0; }
  .row + .row { border-top: 1px solid var(--hairline); }
  .main { flex: 1; min-width: 0; display: flex; align-items: center; gap: 12px; color: inherit; text-decoration: none; }
  .text { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 3px; }
  .name { font-size: 15px; font-weight: var(--weight-regular); letter-spacing: 1px; }
  .blurb { font-size: 12.5px; line-height: 1.45; opacity: 0.92; }
  .open {
    flex: none; white-space: nowrap; height: 30px; padding: 0 16px; border-radius: 15px; line-height: 30px; font-size: 12.5px; color: inherit; text-decoration: none;
    border: 1px solid var(--ghost-border); background: var(--ghost-bg);
  }
  @media (hover: hover) {
    .main:hover .name { text-decoration: underline; text-underline-offset: 3px; }
    .open:hover { border-color: var(--text); }
  }
  .row[data-state='off'] .main { opacity: 0.55; }
}
</style>
