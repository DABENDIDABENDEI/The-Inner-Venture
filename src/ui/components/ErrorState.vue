<script setup lang="ts">
import { useI18n } from '@/core/i18n'
import GlassButton from './GlassButton.vue'

defineProps<{ text?: string; detail?: string }>()
const emit = defineEmits<{ retry: [] }>()
const { t } = useI18n()
</script>

<template>
  <div data-part="error" class="error" role="alert">
    <span>{{ text ?? t('common.error') }}</span>
    <span v-if="detail" class="detail">{{ detail }}</span>
    <GlassButton variant="ghost" size="sm" @click="emit('retry')">{{ t('common.retry') }}</GlassButton>
  </div>
</template>

<style scoped>
@layer components {
  .error { padding: 48px 20px; display: flex; flex-direction: column; align-items: center; gap: 10px; text-align: center; font-size: 13px; }
  .detail { font-size: 11px; opacity: 0.7; word-break: break-all; }
}
</style>
