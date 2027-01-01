<script setup lang="ts">
// 編輯模式頂端：新增組件、美化（全局設定）、自動排列（這一頁自己擺過才有）、完成。
import { useI18n } from '@/core/i18n'
import { Icon } from '@/ui'
defineProps<{ tidy?: boolean }>()
defineEmits<{ add: []; tidy: []; done: [] }>()
const { t } = useI18n()
</script>

<template>
  <div class="bar" data-part="edit-bar">
    <button type="button" class="chip" @click="$emit('add')"><Icon name="plus" :size="16" />{{ t('shell.edit.add') }}</button>
    <RouterLink class="chip" :to="{ name: 'theme-studio' }"><Icon name="palette" :size="16" />{{ t('shell.edit.beautify') }}</RouterLink>
    <button v-if="tidy" type="button" class="chip round" data-act="tidy" :aria-label="t('shell.edit.tidy')" @click="$emit('tidy')"><Icon name="grid" :size="17" /></button>
    <button type="button" class="done" @click="$emit('done')">{{ t('shell.edit.done') }}</button>
  </div>
</template>

<style scoped>
@layer components {
  .bar { position: absolute; z-index: 4; left: 16px; right: 16px; top: calc(max(var(--safe-top), 0px) + 10px); display: flex; align-items: center; gap: 8px; }
  .chip {
    height: 36px; padding: 0 14px; border-radius: 18px; display: flex; align-items: center; gap: 6px; font-size: 12.5px; font-weight: var(--weight-regular);
    border: 1px solid var(--glass-border); background: var(--round-btn-bg); box-shadow: var(--soft-glow, 0 0 10px var(--hairline)); color: inherit; text-decoration: none;
    backdrop-filter: blur(14px); -webkit-backdrop-filter: blur(14px);
  }
  .round { width: 36px; padding: 0; justify-content: center; }
  .done { margin-left: auto; height: 36px; padding: 0 20px; border-radius: 18px; background: var(--pill-bg); color: var(--pill-text); text-shadow: none; box-shadow: var(--pill-glow); font-size: 13px; font-weight: var(--weight-regular); }
}
</style>
