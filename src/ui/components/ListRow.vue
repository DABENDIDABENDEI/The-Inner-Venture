<script setup lang="ts">
// 列表列：左邊頭像或圖示、中間標題和副標、右邊時間或開關。state=highlight 用來標示未讀。
withDefaults(defineProps<{ title: string; subtitle?: string; state?: 'normal' | 'highlight' | 'muted'; as?: string }>(), {
  state: 'normal', as: 'div',
})
</script>

<template>
  <component :is="as" data-part="list-row" :data-state="state" class="row" :class="state">
    <span v-if="$slots.lead" class="lead"><slot name="lead" /></span>
    <span class="main">
      <span class="title">{{ title }}</span>
      <span v-if="subtitle" class="sub">{{ subtitle }}</span>
    </span>
    <span v-if="$slots.trail" class="trail"><slot name="trail" /></span>
  </component>
</template>

<style scoped>
@layer components {
  .row {
    width: 100%; min-height: 62px; padding: 8px 12px 8px 10px; border-radius: 18px;
    display: flex; align-items: center; gap: 12px; text-align: left;
    background: var(--row-bg); border: 1px solid var(--row-border);
  }
  .highlight { background: rgba(232, 241, 242, 0.12); border-color: rgba(255, 198, 221, 0.45); box-shadow: inset 3px 0 0 var(--badge-bg), 0 0 14px rgba(255, 143, 184, 0.18); }
  .muted { opacity: 0.7; }
  .lead { position: relative; flex: none; display: flex; }
  .main { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
  .title { font-size: 15px; font-weight: var(--weight-regular); line-height: 1.4; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .sub { font-size: 12px; line-height: 1.45; opacity: 0.7; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .highlight .sub { color: var(--accent); opacity: 1; }
  .trail { flex: none; display: flex; flex-direction: column; align-items: flex-end; gap: 4px; font-size: 12px; }
}
</style>
