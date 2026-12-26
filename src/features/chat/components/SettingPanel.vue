<script setup lang="ts">
// 聊天設定的一組：小標題加幾列。
import { GlassCard } from '@/ui'

defineProps<{ title: string }>()
</script>

<template>
  <GlassCard radius="card" pad="6px">
    <h3>{{ title }}</h3>
    <slot />
  </GlassCard>
</template>

<style scoped>
@layer features {
  h3 { padding: 8px 12px 4px; font-size: 12px; font-weight: var(--weight-regular); letter-spacing: 1px; color: var(--text-soft); }
  /* 標題下面的第一列不用分隔線。 */
  h3 + :slotted(*)::before { display: none; }
}
</style>
