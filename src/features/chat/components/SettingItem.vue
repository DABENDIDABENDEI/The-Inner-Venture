<script setup lang="ts">
// 聊天設定的一列：圖示、名稱、目前的狀態。給 to 是連結；action 是按鈕；expanded 有值時是可以展開的按鈕。
import { computed } from 'vue'
import { Icon, type IconName } from '@/ui'

const props = withDefaults(defineProps<{ icon: IconName; title: string; hint?: string; value?: string; to?: object; action?: boolean; expanded?: boolean; danger?: boolean }>(), { expanded: undefined })
defineEmits<{ action: [] }>()
const pressable = computed(() => props.action || props.expanded !== undefined)
</script>

<template>
  <component
    :is="to ? 'RouterLink' : pressable ? 'button' : 'div'" :to="to" :type="pressable ? 'button' : undefined"
    class="item" :class="{ danger }" :aria-expanded="expanded" @click="pressable && $emit('action')"
  >
    <span class="ic" aria-hidden="true"><Icon :name="icon" :size="18" /></span>
    <span class="text"><span class="title">{{ title }}</span><span v-if="hint" class="hint">{{ hint }}</span></span>
    <span v-if="value" class="value">{{ value }}</span>
    <slot />
    <Icon v-if="to || pressable" name="forward" :size="16" class="arrow" :class="{ open: expanded }" />
  </component>
</template>

<style scoped>
@layer features {
  .item { position: relative; width: 100%; min-height: 56px; padding: 8px 12px; display: flex; align-items: center; gap: 12px; border-radius: 16px; color: inherit; text-align: start; text-decoration: none; }
  /* 分隔線從文字開始，不穿過圖示。 */
  .item:not(:first-child)::before { content: ''; position: absolute; top: 0; left: 58px; right: 12px; border-top: 1px solid var(--hairline); }
  .ic { flex: none; width: 34px; height: 34px; display: grid; place-items: center; border-radius: 11px; background: var(--accent-soft); }
  .text { flex: 1 1 0; min-width: 0; display: flex; flex-direction: column; gap: 1px; }
  .title { font-size: 14.5px; line-height: 1.45; }
  .hint { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 12px; line-height: 1.5; color: var(--text-soft); }
  .value { flex: 0 1 auto; min-width: 0; max-width: 50%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 13px; color: var(--text-soft); }
  .arrow { flex: none; margin-inline: -4px; opacity: 0.7; }
  .arrow.open { transform: rotate(90deg); }
  .danger { color: var(--danger); }
  .danger .ic { background: var(--ghost-bg); }
  @media (hover: hover) { a.item:hover, button.item:hover { background: var(--ghost-bg); } }
}
</style>
