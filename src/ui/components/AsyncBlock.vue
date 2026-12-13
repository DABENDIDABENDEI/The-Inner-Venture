<script setup lang="ts">
// 包住一段非同步資料：載入中、出錯、空的、有資料四種狀態。
import LoadingState from './LoadingState.vue'
import ErrorState from './ErrorState.vue'
import EmptyState from './EmptyState.vue'

defineProps<{ loading: boolean; error?: unknown; empty?: boolean; emptyText?: string; emptyWhisper?: string }>()
const emit = defineEmits<{ retry: [] }>()
</script>

<template>
  <LoadingState v-if="loading" />
  <ErrorState v-else-if="error" :detail="String(error)" @retry="emit('retry')" />
  <EmptyState v-else-if="empty" :text="emptyText" :whisper="emptyWhisper" />
  <slot v-else />
</template>
