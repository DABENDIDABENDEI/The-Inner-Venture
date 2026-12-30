<script setup lang="ts">
// 即將推出：可以加入願望清單，記在這台裝置上。
import { useI18n } from '@/core/i18n'
import { Icon } from '@/ui'
import AppTile from './AppTile.vue'
import type { SoonItem } from '../types'

defineProps<{ item: SoonItem }>()
const emit = defineEmits<{ wish: [id: string] }>()
const { t } = useI18n()
</script>

<template>
  <div class="row" data-part="list-row" :data-state="item.wished ? 'wished' : undefined">
    <AppTile :icon="item.icon" :size="48" />
    <span class="text">
      <span class="name">{{ t(`store.soon.${item.id}.name`) }}</span>
      <span class="line">{{ t(`store.soon.${item.id}.line`) }}</span>
    </span>
    <button type="button" class="wish" :aria-pressed="item.wished" :aria-label="t('store.wishLabel', { name: t(`store.soon.${item.id}.name`) })" @click="emit('wish', item.id)">
      <Icon name="heart" :size="16" />
      <span>{{ t(item.wished ? 'store.wished' : 'store.wish') }}</span>
    </button>
  </div>
</template>

<style scoped>
@layer features {
  .row { display: flex; align-items: center; gap: 12px; padding: 10px 0; }
  .row + .row { border-top: 1px solid var(--hairline); }
  .row :deep(.tile) { opacity: 0.7; }
  .text { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 3px; }
  .name { font-size: 15px; font-weight: var(--weight-regular); letter-spacing: 1px; }
  .line { font-size: 11.5px; opacity: 0.75; }
  .wish {
    min-width: 58px; height: 32px; padding: 0 12px; border-radius: 16px; display: flex; align-items: center; justify-content: center; gap: 5px;
    font-size: 12px; border: 1px solid var(--ghost-border); background: var(--ghost-bg); color: inherit;
  }
  .row[data-state='wished'] .wish { background: var(--accent-soft); border-color: var(--accent); }
  .row[data-state='wished'] .wish :deep(svg) { fill: var(--accent); stroke: var(--accent); }
}
</style>
