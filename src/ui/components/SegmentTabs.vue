<script setup lang="ts">
// 分段標籤（短信的 全部／未讀／已拉黑、音樂的分類）。look=line：平分寬度，選到的下面畫一條線，用在一個畫面的主要分頁。
export interface TabItem { id: string; label: string; count?: number }

const model = defineModel<string>({ required: true })
withDefaults(defineProps<{ items: TabItem[]; label: string; look?: 'pill' | 'line' }>(), { look: 'pill' })
</script>

<template>
  <div data-part="tabs" role="tablist" :aria-label="label" class="tabs" :class="look">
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
  .line { gap: 0; padding: 0; border-bottom: 1px solid var(--hairline); }
  .line .tab { flex: 1; height: 46px; padding: 0 8px; border: 0; border-radius: 0; background: none; box-shadow: none; font-size: 14.5px; letter-spacing: 1px; opacity: 0.72; }
  .line .tab[data-state='on'] { color: inherit; text-shadow: inherit; opacity: 1; }
  .line .tab[data-state='on']::after { content: ''; position: absolute; left: 50%; bottom: 0; width: 34px; height: 3px; margin-left: -17px; border-radius: 3px; background: var(--accent); box-shadow: 0 0 8px var(--accent-glow); }
  .line .count { position: static; display: inline-block; margin-inline-start: 6px; }
}
</style>
