<script setup lang="ts">
// 點一則短信的操作：複製、重新回覆、刪除。
import { computed } from 'vue'
import { formatTime, useI18n } from '@/core/i18n'
import { BottomSheet } from '@/ui'
import type { SmsMessage } from '../types'

export type SmsAction = 'copy' | 'again' | 'remove'
const open = defineModel<boolean>('open', { required: true })
const props = defineProps<{ message?: SmsMessage; redo: boolean }>()
const emit = defineEmits<{ act: [action: SmsAction] }>()
const { t } = useI18n()
const actions = computed<SmsAction[]>(() => ['copy', ...(props.redo ? ['again' as const] : []), 'remove'])
</script>

<template>
  <BottomSheet v-model:open="open" :title="`${t('sms.message.title')} · ${message ? formatTime(new Date(message.at)) : ''}`">
    <div class="list">
      <button v-for="a in actions" :key="a" type="button" class="row" :data-action="a" @click="emit('act', a)">{{ t(`sms.message.${a}`) }}</button>
    </div>
  </BottomSheet>
</template>

<style scoped>
@layer features {
  .list { display: flex; flex-direction: column; padding-bottom: 8px; }
  .row { min-height: 46px; padding: 0; text-align: start; font-size: 15px; border-bottom: 1px solid var(--hairline); }
  .row:last-child { border-bottom: 0; }
  .row[data-action=remove] { color: var(--danger); }
  .row:hover { padding-inline-start: 6px; }
}
</style>
