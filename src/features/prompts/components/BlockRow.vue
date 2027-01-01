<script setup lang="ts">
// 一個提示詞區塊：上下移動、角色、標題、內容預覽、開關。
import { useI18n } from '@/core/i18n'
import { Icon, ToggleSwitch } from '@/ui'
import { blockName } from '../logic/names'
import type { PromptBlock } from '../types'
defineProps<{ block: PromptBlock; first: boolean; last: boolean }>()
defineEmits<{ up: []; down: []; edit: []; toggle: [on: boolean] }>()
const { t } = useI18n()
</script>

<template>
  <div class="row" data-part="list-row" :data-state="block.on ? 'on' : 'off'">
    <div class="mv">
      <button type="button" :disabled="first" :aria-label="t('prompts.up', { name: blockName(block.title) })" @click="$emit('up')"><Icon name="down" :size="16" class="flip" /></button>
      <button type="button" :disabled="last" :aria-label="t('prompts.down', { name: blockName(block.title) })" @click="$emit('down')"><Icon name="down" :size="16" /></button>
    </div>
    <button type="button" class="main" @click="$emit('edit')">
      <span class="top"><span class="role" :data-role="block.role">{{ t(`prompts.roles.${block.role}`) }}</span><span class="title">{{ blockName(block.title) }}</span></span>
      <span class="text">{{ block.text }}</span>
    </button>
    <ToggleSwitch :model-value="block.on" :label="t('prompts.blockOn', { name: blockName(block.title) })" @update:model-value="$emit('toggle', $event)" />
  </div>
</template>

<style scoped>
@layer features {
  .row {
    display: flex; align-items: center; gap: 12px; padding: 12px var(--card-inset);
    border-radius: 18px; border: 1px solid var(--row-border); background: var(--row-bg);
  }
  [data-state='off'] .main { opacity: 0.84; }
  @media (hover: hover) {
    .row:has(.main:hover) { border-color: var(--text); }
    .mv button:enabled:hover { background: var(--ghost-bg); border-radius: 8px; }
  }
  .mv { display: flex; flex-direction: column; margin-inline-start: -7px; }
  .mv button { width: 30px; height: 30px; display: flex; align-items: center; justify-content: center; color: inherit; }
  .mv button:disabled { opacity: 0.25; }
  .flip { transform: rotate(180deg); }
  .main { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 6px; text-align: left; color: inherit; }
  .top, .text { max-width: 100%; }
  .top { display: flex; align-items: center; gap: 8px; }
  .role { flex: none; height: 18px; padding: 0 7px; border-radius: 6px; border: 1px solid var(--ghost-border); font-size: 10px; line-height: 16px; letter-spacing: 1px; }
  .role[data-role='system'] { border-color: rgb(var(--rose-soft-rgb) / 0.55); color: var(--accent); }
  .title { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 15px; font-weight: var(--weight-regular); }
  .text { font-size: 12.5px; line-height: 1.6; opacity: 0.94; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; font-family: ui-monospace, 'SF Mono', Menlo, monospace; }
}
</style>
