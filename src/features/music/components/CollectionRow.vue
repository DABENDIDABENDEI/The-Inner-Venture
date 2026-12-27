<script setup lang="ts">
// 收藏夾列表的一列：編號、封面、名字、說明、更多。
import { useI18n } from '@/core/i18n'
import CoverTile from './CoverTile.vue'
import IconBtn from './IconBtn.vue'
import type { Collection } from '../types'
defineProps<{ item: Collection; index: number; to: object; active?: boolean }>()
defineEmits<{ more: [] }>()
const { t } = useI18n()
</script>

<template>
  <div class="row" data-part="list-row" :data-state="active ? 'active' : undefined">
    <RouterLink :to="to" class="main">
      <span class="no">{{ String(index + 1).padStart(2, '0') }}</span>
      <CoverTile :cover="item.cover" :size="48" />
      <span class="txt">
        <span class="name">{{ item.name }}</span>
        <span class="meta">{{ t('music.library.count', { n: item.count }) }} · {{ item.note }}</span>
      </span>
    </RouterLink>
    <IconBtn icon="more" :label="t('music.moreOf', { name: item.name })" @click="$emit('more')" />
  </div>
</template>

<style scoped>
@layer features {
  .row { height: 64px; padding-inline-end: calc(var(--card-inset) - 10px); display: flex; align-items: center; border-radius: 16px; border: 1px solid transparent; }
  .row[data-state='active'] { border-color: var(--row-border); background: var(--row-bg); box-shadow: var(--soft-glow, 0 0 10px var(--hairline)); }
  .main { flex: 1; min-width: 0; height: 100%; display: flex; align-items: center; gap: 12px; padding-inline-start: var(--card-inset); color: inherit; text-decoration: none; }
  @media (hover: hover) {
    .row:has(.main:hover) { border-color: var(--text-soft); }
  }
  .no { flex: none; width: 20px; font-size: 12px; opacity: 0.6; }
  .txt { gap: 3px; min-width: 0; display: flex; flex-direction: column; }
  .name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 14px; font-weight: var(--weight-regular); }
  .meta { font-size: 12px; opacity: 0.92; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  @container phone (max-width: 359px) {
    .main { gap: 8px; }
  }
}
</style>
