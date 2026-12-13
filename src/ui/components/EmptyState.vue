<script setup lang="ts">
import { useI18n } from '@/core/i18n'
defineProps<{ text?: string; whisper?: string }>()
const { t } = useI18n()
</script>

<template>
  <div data-part="empty" class="empty">
    <span>{{ text ?? t('common.empty') }}</span>
    <span v-if="whisper" class="serif whisper">{{ whisper }}</span>
    <slot />
  </div>
</template>

<style scoped>
@layer components {
  .empty { padding: 56px 20px; display: flex; flex-direction: column; align-items: center; gap: 6px; text-align: center; font-size: 13px; line-height: 1.7; opacity: 0.8; }
  .whisper { font-size: 16px; }
}
</style>
