<script setup lang="ts">
// 設定頁的一列：左邊標題和說明，右邊放開關、選項或箭頭。給 to 就變成連結。
import { Icon } from '@/ui'

defineProps<{ title: string; hint?: string; to?: object; stacked?: boolean }>()
</script>

<template>
  <RouterLink v-if="to" :to="to" class="item link" data-part="list-row">
    <span class="text"><span class="title">{{ title }}</span><span v-if="hint" class="hint">{{ hint }}</span></span>
    <slot />
    <Icon name="forward" :size="18" class="arrow" />
  </RouterLink>
  <div v-else class="item" :class="{ stacked }" data-part="list-row">
    <span class="text"><span class="title">{{ title }}</span><span v-if="hint" class="hint">{{ hint }}</span></span>
    <slot />
  </div>
</template>

<style scoped>
@layer components {
  .item { min-height: 56px; padding: 10px 16px; display: flex; align-items: center; gap: 12px; color: inherit; text-decoration: none; }
  .item + .item { border-top: 1px solid var(--hairline); }
  .stacked { flex-direction: column; align-items: stretch; }
  .text { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
  .title { font-size: 14px; font-weight: var(--weight-regular); line-height: 1.4; }
  .hint { font-size: 11.5px; line-height: 1.5; opacity: 0.75; }
  .arrow { opacity: 0.7; flex: none; }
}
</style>
