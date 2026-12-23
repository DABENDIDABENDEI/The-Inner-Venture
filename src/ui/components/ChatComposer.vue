<script setup lang="ts">
// 聊天輸入列（短信、對話共用）：電腦上 Enter 送出、Shift+Enter 換行；手機上 Enter 換行（之後可在設定改）。
import { platform } from '@/core/platform'
import Icon from './Icon.vue'

const model = defineModel<string>({ required: true })
defineProps<{ placeholder: string; sendLabel: string }>()
const emit = defineEmits<{ send: [] }>()

function onKey(e: KeyboardEvent): void {
  if (e.key === 'Enter' && !e.shiftKey && platform.hasHover && !e.isComposing) {
    e.preventDefault()
    emit('send')
  }
}
</script>

<template>
  <form class="composer" data-part="input" @submit.prevent="emit('send')">
    <textarea v-model="model" rows="1" class="field" :placeholder="placeholder" :aria-label="placeholder" @keydown="onKey" />
    <button type="submit" class="send" :aria-label="sendLabel" :disabled="!model.trim()"><Icon name="send" :size="20" /></button>
  </form>
</template>

<style scoped>
@layer components {
  .composer { display: flex; align-items: flex-end; gap: 8px; padding: 6px; border-radius: 26px; border: 1px solid var(--glass-border); background: var(--glass-bg); box-shadow: var(--glass-shadow); backdrop-filter: var(--glass-blur); -webkit-backdrop-filter: var(--glass-blur); }
  .field { min-width: 0; flex: 1; min-height: 40px; max-height: 120px; padding: 9px 12px; border: 0; background: none; outline: none; resize: none; font-size: 14px; line-height: 1.5; text-shadow: none; }
  .field::placeholder { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .send { width: 44px; height: 44px; flex: none; border-radius: 50%; display: flex; align-items: center; justify-content: center; background: var(--pill-bg); color: var(--pill-text); }
  .send:disabled { opacity: 0.45; }
}
</style>
