<script setup lang="ts">
// 設置的一列：左邊有顏色的小圖示和標題，右邊是目前的值和箭頭，或放一個開關。
// 給 to 就是連結；給 action 就是按鈕（點了發 action 事件）；都沒有時只顯示。
import { Icon, type IconName } from '@/ui'

export type RowTint = 'green' | 'blue' | 'purple' | 'yellow' | 'orange' | 'pink' | 'gray'
defineProps<{ icon: IconName; tint: RowTint; title: string; hint?: string; value?: string; to?: object; action?: boolean }>()
defineEmits<{ action: [] }>()
</script>

<template>
  <component
    :is="to ? 'RouterLink' : action ? 'button' : 'div'" :to="to" :type="action ? 'button' : undefined"
    class="row" data-part="list-row" :data-tint="tint" @click="action && $emit('action')"
  >
    <span class="ic" aria-hidden="true"><Icon :name="icon" :size="18" /></span>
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
    --c: 200, 215, 255;
    position: relative; width: 100%; min-height: 52px; padding: 8px 14px; display: flex; align-items: center; gap: 12px;
    color: inherit; text-decoration: none; text-align: left;
  }
  /* 分隔線從標題開始，不畫在圖示下面。 */
  .row + .row::before { content: ''; position: absolute; top: 0; left: 58px; right: 0; border-top: 1px solid var(--hairline); }
  .ic {
    width: 32px; height: 32px; flex: none; border-radius: 10px; display: flex; align-items: center; justify-content: center;
    background: rgba(var(--c), 0.24); border: 1px solid rgba(var(--c), 0.5); color: rgb(var(--c)); text-shadow: none;
  }
  [data-tint='green'] { --c: 150, 222, 190; }
  [data-tint='blue'] { --c: 160, 200, 255; }
  [data-tint='purple'] { --c: 200, 180, 255; }
  [data-tint='yellow'] { --c: 245, 222, 150; }
  [data-tint='orange'] { --c: 255, 190, 160; }
  [data-tint='pink'] { --c: 255, 180, 210; }
  .text { flex: 1; min-width: 0; display: flex; flex-direction: column; }
  .title { font-size: 14.5px; line-height: 1.4; }
  .hint { font-size: 11.5px; line-height: 1.4; opacity: 0.75; }
  .value { flex: none; max-width: 45%; font-size: 13px; opacity: 0.8; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .arrow { flex: none; opacity: 0.55; margin-left: -4px; }
}
</style>
