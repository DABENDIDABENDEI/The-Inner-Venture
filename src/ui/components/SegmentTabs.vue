<script setup lang="ts">
// 分段標籤（短信的 全部／未讀／已拉黑、音樂的分類）。
export interface TabItem { id: string; label: string; count?: number }

const model = defineModel<string>({ required: true })
defineProps<{ items: TabItem[]; label: string }>()
</script>

<template>
  <div data-part="tabs" role="tablist" :aria-label="label" class="tabs">
    <button
      v-for="item in items" :key="item.id" type="button" role="tab"
      :aria-selected="model === item.id" :data-state="model === item.id ? 'on' : 'off'"
      class="tab" @click="model = item.id"
    >
      <span>{{ item.label }}</span>
      <span v-if="item.count" data-part="badge" class="count">{{ item.count }}</span>
    </button>
  </div>
</template>

<style scoped>
@layer components {
  .tabs { display: flex; gap: 8px; overflow-x: auto; scrollbar-width: none; padding: 6px 2px; }
  .tab {
    position: relative; flex: none; height: 36px; padding: 0 18px; border-radius: 18px; font-size: 12.5px;
    border: 1px solid var(--ghost-border); background: var(--round-btn-bg); opacity: 0.88;
  }
  .tab[data-state='on'] { background: var(--pill-bg); color: var(--pill-text); text-shadow: none; box-shadow: var(--pill-glow); opacity: 1; font-weight: var(--weight-regular); }
  .count {
    position: absolute; right: -4px; top: -6px; min-width: 18px; height: 18px; padding: 0 5px; border-radius: 9px;
    background: var(--badge-bg); color: var(--badge-text); font-size: 10.5px; line-height: 18px; text-shadow: none; box-shadow: var(--badge-glow);
  }
}
</style>
