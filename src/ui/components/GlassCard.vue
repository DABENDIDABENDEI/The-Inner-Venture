<script setup lang="ts">
withDefaults(defineProps<{ as?: string; radius?: 'card' | 'panel' | 'dock'; pad?: string }>(), { as: 'section', radius: 'panel', pad: '16px 18px' })
</script>

<template>
  <component :is="as" data-part="glass-card" class="glass" :class="`r-${radius}`" :style="{ padding: `var(--widget-pad, ${pad})` }">
    <slot />
  </component>
</template>

<style scoped>
@layer components {
  .glass {
    border: var(--glass-bw, 1px) solid var(--glass-border);
    background: var(--glass-bg);
    box-shadow: var(--glass-shadow);
    backdrop-filter: var(--glass-blur);
    -webkit-backdrop-filter: var(--glass-blur);
  }
  .r-card { border-radius: var(--radius-card); }
  .r-panel { border-radius: var(--radius-panel); }
  .r-dock { border-radius: var(--radius-dock); }
}
</style>
