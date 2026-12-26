<script setup lang="ts">
// 列表列：左邊頭像或圖示、中間標題和副標、右邊時間或開關。state=highlight 用來標示未讀。
withDefaults(defineProps<{ title: string; subtitle?: string; state?: 'normal' | 'highlight' | 'muted'; as?: string | object }>(), {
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
    width: 100%; min-height: 70px; padding: 11px var(--card-inset); border-radius: 18px;
    display: flex; align-items: center; gap: 12px; text-align: left;
    background: var(--row-bg); border: 1px solid var(--row-border);
  }
  .highlight { border-color: var(--accent); box-shadow: inset 3px 0 var(--badge-bg); }
  .muted { opacity: 0.7; }
  .lead { position: relative; flex: none; display: flex; }
  .main { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 4px; }
  .title { font-size: 15px; font-weight: var(--weight-regular); line-height: 1.4; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .sub { font-size: 13px; line-height: 1.5; opacity: 0.92; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .highlight .sub { opacity: 1; }
  .trail { flex: none; display: flex; flex-direction: column; align-items: flex-end; gap: 4px; font-size: 12px; }
}
</style>
