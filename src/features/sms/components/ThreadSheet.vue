<script setup lang="ts">
// 這段短信的設定：主動發短信、去對話或角色卡、拉黑、刪除。拉黑和刪除會先問。通知號碼只能刪除。
import { computed, ref } from 'vue'
import { featureRoute, isUsable } from '@/core/feature'
import { useI18n } from '@/core/i18n'
import { BottomSheet, ModalDialog, SegPick } from '@/ui'
import { EVERY } from '../logic/nudge'
import type { SmsThread } from '../types'

const open = defineModel<boolean>('open', { required: true })
const props = defineProps<{ thread: SmsThread; interval: number; shut: boolean; empty: boolean }>()
const emit = defineEmits<{ every: [hours: number]; block: [on: boolean]; clear: []; openChat: [] }>()
const { t } = useI18n()
const every = computed({ get: () => String(props.interval), set: (v) => emit('every', Number(v)) })
const options = computed(() => EVERY.map((h) => ({ v: String(h), label: h ? t('sms.every.hours', { n: h }) : t('sms.every.off') })))
const asking = ref<'block' | 'clear'>('block')
const confirming = ref(false)
function confirm(what: 'block' | 'clear'): void {
  asking.value = what
  confirming.value = true
}
function sure(): void {
  open.value = false
  if (asking.value === 'block') emit('block', true)
  else emit('clear')
}
function free(where: 'number' | 'chat'): void {
  open.value = false
  if (where === 'chat') emit('openChat')
  else emit('block', false)
}
</script>

<template>
  <BottomSheet v-model:open="open" :title="thread.name">
    <div v-if="!thread.notice" class="set">
      <span class="label">{{ t('sms.every.title') }}</span>
      <SegPick v-model="every" block :options="options" :label="t('sms.every.title')" />
      <p class="hint">{{ t('sms.every.hint') }}</p>
    </div>
    <div class="list">
      <button v-if="shut" type="button" class="row" data-act="open-chat" @click="free('chat')">{{ t('sms.info.openChat') }}</button>
      <template v-if="!thread.notice">
        <RouterLink v-if="isUsable('chat')" class="row" :to="featureRoute('chat', 'room', { with: thread.id })">{{ t('sms.info.chat') }}</RouterLink>
        <RouterLink v-if="isUsable('character')" class="row" :to="featureRoute('character', 'edit', { id: thread.id })">{{ t('sms.info.card') }}</RouterLink>
        <button v-if="thread.blockedAt" type="button" class="row" data-act="unblock" @click="free('number')">{{ t('sms.info.unblock') }}</button>
        <button v-else type="button" class="row danger" data-act="block" @click="confirm('block')">{{ t('sms.info.block') }}</button>
      </template>
      <button v-if="!empty" type="button" class="row danger" data-act="clear" @click="confirm('clear')">{{ t('sms.info.clear') }}</button>
    </div>
  </BottomSheet>
  <ModalDialog
    v-model:open="confirming" danger :title="t(`sms.info.${asking}Ask`, { name: thread.name })" :message="t(`sms.info.${asking}Hint`)"
    :confirm-text="t(`sms.info.${asking}Yes`)" @confirm="sure"
  />
</template>

<style scoped>
@layer features {
  .set { display: flex; flex-direction: column; gap: 10px; padding-bottom: 12px; border-bottom: 1px solid var(--hairline); }
  .label { font-size: 15px; }
  .set :deep([data-part=segment] button) { height: 36px; padding: 0 4px; }
  .hint { font-size: 12.5px; line-height: 1.6; color: var(--text-soft); }
  .list { display: flex; flex-direction: column; padding-bottom: 8px; }
  .row { min-height: 48px; padding: 0; display: flex; align-items: center; text-align: start; font-size: 15px; color: inherit; text-decoration: none; border-bottom: 1px solid var(--hairline); }
  .row:last-child { border-bottom: 0; }
  .row:hover { padding-inline-start: 6px; }
  .danger { color: var(--danger); }
}
</style>
