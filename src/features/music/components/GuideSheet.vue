<script setup lang="ts">
// 從「音樂設置」打開的搭建步驟。
import { useI18n } from '@/core/i18n'
import { BottomSheet } from '@/ui'
import ServerSteps from './ServerSteps.vue'

const open = defineModel<boolean>('open', { required: true })
const emit = defineEmits<{ done: [] }>()
const { t } = useI18n()
</script>

<template>
  <BottomSheet v-model:open="open" :title="t('music.guide.title')">
    <ServerSteps @done="open = false; emit('done')" />
  </BottomSheet>
</template>
