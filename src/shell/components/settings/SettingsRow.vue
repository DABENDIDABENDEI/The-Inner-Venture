<script setup lang="ts">
// 設置的一列：左邊有顏色的小圖示和標題，右邊是目前的值和箭頭，或放一個開關。
// 給 to 就是連結；給 action 就是按鈕（點了發 action 事件）；都沒有時只顯示。
import { Icon, type IconName } from '@/ui'

export type RowTint = 'green' | 'blue' | 'purple' | 'yellow' | 'orange' | 'pink' | 'gray'
defineProps<{ icon: IconName; tint?: RowTint; title: string; hint?: string; value?: string; to?: object; action?: boolean }>()
defineEmits<{ action: [] }>()
</script>

<template>
  <component
    :is="to ? 'RouterLink' : action ? 'button' : 'div'" :to="to" :type="action ? 'button' : undefined"
    class="row" data-part="list-row" :data-tint="tint" @click="action && $emit('action')"
  >
    <span class="ic" aria-hidden="true"><Icon :name="icon" :size="21" /></span>
    <span class="text">
      <span class="title">{{ title }}</span>
      <span v-if="hint" class="hint">{{ hint }}</span>
    </span>
    <span v-if="value" class="value">{{ value }}</span>
    <slot />
    <Icon v-if="to || action" name="forward" :size="16" class="arrow" />
  </component>
</template>

<style scoped>
@layer components {
  .row {
    position: relative; width: 100%; min-height: 60px; padding: 10px var(--row-pad); display: flex; align-items: center; gap: 12px;
    color: inherit; text-decoration: none; text-align: left;
  }
  .row + .row::before { content: ''; position: absolute; top: 0; left: var(--row-pad); right: var(--row-pad); border-top: 1px solid var(--hairline); }
  .ic { display: flex; flex: none; color: var(--settings-primary); }
  [data-tint='pink'] .ic { color: var(--settings-danger); }
  [data-tint='green'] .ic { color: var(--settings-ok); }
  .text { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
  .title { font-size: 15px; line-height: 1.45; }
  .hint { font-size: 12.5px; line-height: 1.4; color: var(--settings-muted); }
  .value { max-width: 46%; font-size: 14px; color: var(--settings-muted); }
  .arrow { flex: none; color: var(--settings-muted); margin-left: -6px; }
  @media (hover: hover) {
    a.row:hover, button.row:hover { background: var(--ghost-bg); }
  }
  @container (max-width: 360px) {
    .row { gap: 8px; }
    .title { font-size: 14px; }
    .value { font-size: 13px; }
  }
}
</style>
