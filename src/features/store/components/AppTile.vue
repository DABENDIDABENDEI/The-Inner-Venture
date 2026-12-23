<script setup lang="ts">
// 商城裡的圖示方塊，和主畫面圖示同一種玻璃感。
import { Icon, type IconName } from '@/ui'

withDefaults(defineProps<{ icon: string; size?: number }>(), { size: 52 })
</script>

<template>
  <span class="tile" data-part="store-tile" :style="{ '--s': `${size}px` }"><Icon :name="icon as IconName" :size="Math.round(size * 0.46)" :stroke-width="1.3" /></span>
</template>

<style scoped>
@layer features {
  .tile {
    width: var(--s); height: var(--s); flex: none; display: flex; align-items: center; justify-content: center;
    border-radius: calc(var(--s) * 0.3); border: 1px solid var(--glass-border); background: var(--icon-bg); box-shadow: var(--glass-shadow);
  }
}
</style>
