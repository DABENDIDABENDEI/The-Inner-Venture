<script setup lang="ts">
// 沒有底色的圖示按鈕。filled：把圖示填滿（例如已收藏的愛心）。
import { Icon, type IconName } from '@/ui'
withDefaults(defineProps<{ icon: IconName; label: string; size?: number; filled?: boolean; pressed?: boolean }>(), { size: 20 })
</script>

<template>
  <button type="button" class="ib" :aria-label="label" :aria-pressed="pressed" :data-state="filled ? 'on' : 'off'">
    <Icon :name="icon" :size="size" :stroke-width="icon === 'more' ? 2.8 : 1.5" :class="{ fill: filled }" />
  </button>
</template>

<style scoped>
@layer features {
  .ib { width: 40px; height: 40px; flex: none; display: flex; align-items: center; justify-content: center; color: inherit; }
  .fill { fill: var(--accent); stroke: var(--accent); filter: drop-shadow(0 0 6px rgb(var(--rose-soft-rgb) / 0.7)); }
  @media (hover: hover) { .ib:hover { border-radius: 50%; background: var(--ghost-bg); } }
}
</style>
