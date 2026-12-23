<script setup lang="ts">
// 上一頁／下一頁的箭頭，給滑鼠用。預設不顯示，要不要顯示、放在哪裡由主畫面決定。
import { useI18n } from '@/core/i18n'

defineProps<{ count: number; active: number }>()
defineEmits<{ pick: [page: number] }>()
const { t } = useI18n()
</script>

<template>
  <template v-if="count > 1">
    <button
      type="button" class="flip prev" data-home-pager-control data-gesture-lock :disabled="active <= 0" :aria-label="t('shell.home.prev')"
      @pointerdown.stop @click="$emit('pick', active - 1)"
    >
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
    </button>
    <button
      type="button" class="flip next" data-home-pager-control data-gesture-lock :disabled="active >= count - 1" :aria-label="t('shell.home.next')"
      @pointerdown.stop @click="$emit('pick', active + 1)"
    >
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>
    </button>
  </template>
</template>

<style scoped>
@layer components {
  .flip { display: none; place-items: center; }
  .flip svg { width: 20px; height: 20px; fill: none; stroke: currentColor; stroke-width: 2.2; stroke-linecap: round; stroke-linejoin: round; }
}
</style>
