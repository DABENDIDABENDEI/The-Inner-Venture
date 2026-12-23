<script setup lang="ts">
withDefaults(defineProps<{ as?: string; radius?: 'card' | 'panel' | 'dock'; pad?: string }>(), { as: 'section', radius: 'panel', pad: '16px 18px' })
</script>

<template>
  <component :is="as" data-part="glass-card" class="glass" :class="`r-${radius}`" :style="{ '--card-pad': pad }">
    <slot />
  </component>
</template>

<style scoped>
@layer components {
  .glass {
    /* 讓功能頁能單獨調整某一側，桌面小工具仍可依尺寸縮放內距。 */
    padding: var(--widget-pad, var(--card-pad));
    border: var(--glass-bw, 1px) solid var(--glass-border);
    background: var(--glass-bg);
    box-shadow: var(--glass-shadow);
    /* 卡片一次會有很多張，預設不即時模糊背景：手機每多一塊就多一層，畫面會一塊一塊出現。 */
    backdrop-filter: var(--card-blur);
    -webkit-backdrop-filter: var(--card-blur);
  }
  .r-card { border-radius: var(--radius-card); }
  .r-panel { border-radius: var(--radius-panel); }
  .r-dock { border-radius: var(--radius-dock); }
}
</style>
