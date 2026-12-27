<script setup lang="ts">
// 聊天室名字下面那一行。換字時淡入淡出，點一下打開角色狀態。
import { useI18n } from '@/core/i18n'

defineProps<{ text: string; typing: boolean }>()
defineEmits<{ open: [] }>()
const { t } = useI18n()
</script>

<template>
  <button type="button" class="line" data-part="chat-status" :data-state="typing ? 'typing' : 'idle'" :title="t('chat.status.title')" aria-haspopup="dialog" @click="$emit('open')">
    <Transition name="swap" mode="out-in"><span :key="text" class="text" :role="typing ? 'status' : undefined">{{ text }}</span></Transition>
  </button>
</template>

<style scoped>
@layer features {
  .line { position: relative; display: block; max-width: 100%; text-align: start; font-size: inherit; line-height: inherit; color: inherit; }
  /* 連名字一起都按得到。 */
  .line::after { content: ''; position: absolute; inset: -26px -10px -6px -4px; }
  .text { display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .line[data-state='typing'] { color: var(--accent); }
  .swap-enter-active, .swap-leave-active { transition: opacity 0.18s; }
  .swap-enter-from, .swap-leave-to { opacity: 0; }
  @media (prefers-reduced-motion: reduce) { .swap-enter-active, .swap-leave-active { transition: none; } }
}
</style>
