<script setup lang="ts">
// 資料夾的分頁：選中的那個沒有自己的底，由外框畫成和面板連在一起的一塊（FolderBox）。
// icons：空間不夠時，沒選中的只顯示圖示；fill：平分寬度；side：寬螢幕時直排在左邊。
import type { IconName } from '../icons/paths'
import Icon from './Icon.vue'

export interface FolderTab { id: string; label: string; icon?: IconName; count?: number; danger?: boolean }
const model = defineModel<string>({ required: true })
defineProps<{ items: FolderTab[]; label: string; icons?: boolean; fill?: boolean; side?: boolean }>()
</script>

<template>
  <div role="tablist" :aria-label="label" class="tabs" :class="{ icons, fill, side }" data-part="tabs">
    <button
      v-for="item in items" :key="item.id" type="button" role="tab" class="tab" :data-tab="item.id" :data-danger="item.danger || undefined"
      :aria-selected="model === item.id" :aria-label="item.count ? `${item.label} ${item.count}` : item.label" :data-state="model === item.id ? 'on' : 'off'" @click="model = item.id"
    >
      <Icon v-if="item.icon" :name="item.icon" :size="16" /><span class="word">{{ item.label }}</span>
      <span v-if="item.count" class="badge" data-part="badge">{{ item.count }}</span>
    </button>
  </div>
</template>

<style scoped>
@layer components {
  .tabs { height: 46px; display: flex; align-items: flex-end; gap: 8px; }
  .tab {
    position: relative; flex: 0 1 auto; min-width: 0; height: 36px; margin-bottom: 5px; padding: 0 14px; border-radius: 18px;
    display: flex; align-items: center; justify-content: center; gap: 6px; font-size: 12.5px; color: inherit; white-space: nowrap;
    border: 1px solid var(--ghost-border); background: var(--round-btn-bg); opacity: 0.88;
  }
  .tab :deep(svg) { flex: none; }
  .word { overflow: hidden; text-overflow: ellipsis; }
  .tab[data-danger][data-state='off'] { color: var(--danger); }
  .tab[data-state='on'] { height: 46px; margin: 0; padding: 0 18px; border-color: transparent; border-radius: 18px 18px 0 0; background: none; opacity: 1; font-size: 13.5px; font-weight: var(--weight-regular); color: var(--folder-ink, inherit); }
  .badge {
    position: absolute; right: -4px; top: -6px; min-width: 18px; height: 18px; padding: 0 5px; border-radius: 9px;
    background: var(--badge-bg); color: var(--badge-text); font-size: 10.5px; line-height: 18px; text-shadow: none; box-shadow: var(--badge-glow);
  }
  .tab[data-state='on'] .badge { position: static; }
  .fill { display: grid; grid-auto-flow: column; grid-auto-columns: minmax(min-content, 1fr); gap: 6px; }
  .fill .tab { padding: 0 4px; gap: 4px; font-size: 11.5px; }
  .fill .tab[data-state='on'] { font-size: 12.5px; }
  @container phone (max-width: 479px) {
    .icons .tab[data-state='off'] { width: 48px; flex-shrink: 1; padding: 0; }
    .icons .tab[data-state='off'] .word { display: none; }
  }
  @container phone (max-width: 359px) { .fill .tab :deep(svg) { display: none; } }
  @container phone (max-width: 400px) { .fill .tab:lang(en) :deep(svg) { display: none; } }
  @container phone (min-width: 1000px) {
    .side { height: auto; display: flex; flex-direction: column; align-items: stretch; gap: 6px; }
    .side .tab, .side .tab[data-state='on'] { height: 44px; margin: 0; padding: 0 16px; justify-content: flex-start; gap: 10px; border: 1px solid transparent; border-radius: 16px; background: none; font-size: 13.5px; }
    .side .tab[data-state='on'] { border-color: var(--folder-line, var(--glass-border)); background: var(--folder-bg, var(--panel-bg)); }
    .side .badge, .side .tab[data-state='on'] .badge { position: static; margin-left: auto; }
  }
}
</style>
