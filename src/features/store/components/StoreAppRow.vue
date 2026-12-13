<script setup lang="ts">
// 一個應用：圖示、名字、一句話；右邊是「打開」或「開啟」。點整列看詳情。
import { useI18n } from '@/core/i18n'
import { featureRoute } from '@/core/feature'
import { GlassButton } from '@/ui'
import AppTile from './AppTile.vue'
import type { CatalogApp } from '../composables/useCatalog'

defineProps<{ app: CatalogApp }>()
const emit = defineEmits<{ enable: [id: string] }>()
const { t } = useI18n()
</script>

<template>
  <div class="row" data-part="list-row" :data-state="app.on ? 'on' : 'off'">
    <RouterLink :to="featureRoute('store', 'item', { id: app.id })" class="main">
      <AppTile :icon="app.icon" :size="48" />
      <span class="text">
        <span class="name">{{ app.name }}</span>
        <span class="blurb">{{ app.blurb }}</span>
      </span>
    </RouterLink>
    <RouterLink v-if="app.on" :to="featureRoute(app.id)" class="open">{{ t('store.open') }}</RouterLink>
    <GlassButton v-else size="sm" @click="emit('enable', app.id)">{{ t('store.get') }}</GlassButton>
  </div>
</template>

<style scoped>
@layer features {
  .row { display: flex; align-items: center; gap: 10px; padding: 10px 0; }
  .row + .row { border-top: 1px solid var(--hairline); }
  .main { flex: 1; min-width: 0; display: flex; align-items: center; gap: 12px; color: inherit; text-decoration: none; }
  .text { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 3px; }
  .name { font-size: 15px; font-weight: var(--weight-regular); letter-spacing: 1px; }
  .blurb { font-size: 11.5px; opacity: 0.75; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .open {
    height: 30px; padding: 0 16px; border-radius: 15px; line-height: 30px; font-size: 12.5px; color: inherit; text-decoration: none;
    border: 1px solid var(--ghost-border); background: var(--ghost-bg);
  }
  .row[data-state='off'] :deep(.tile) { opacity: 0.55; }
}
</style>
