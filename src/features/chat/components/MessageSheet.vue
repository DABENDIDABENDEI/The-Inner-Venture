<script setup lang="ts">
// 點一則訊息的操作：引用、收藏、複製、編輯、重新生成、從這裡重來、記到隨筆、刪除。
import { computed, nextTick, ref, watch } from 'vue'
import { isUsable } from '@/core/feature'
import { formatTime, useI18n } from '@/core/i18n'
import { BottomSheet, GlassButton, TextField, useDraft } from '@/ui'
import type { ChatMessage } from '../types'
import { starredBy } from '../logic/stars'
import CallLines from './CallLines.vue'

export type MessageAction = 'quote' | 'star' | 'unstar' | 'keep' | 'copy' | 'again' | 'rewind' | 'note' | 'call' | 'remove' | 'removeAfter'
const open = defineModel<boolean>('open', { required: true })
/** mute：他現在不能回（拉黑中）。 */
const props = defineProps<{ message?: ChatMessage; isLastTurn: boolean; isLast: boolean; mute?: boolean; nameOf: (who?: string) => string }>()
const emit = defineEmits<{ act: [action: MessageAction]; edit: [text: string] }>()
const { t } = useI18n()
const editing = ref(false)
const text = ref('')
const { dirty, mark } = useDraft(() => (editing.value ? text.value : ''))
const actions = computed<(MessageAction | 'edit')[]>(() => {
  const m = props.message
  if (!m) return []
  return [
    ...(props.mute ? [] : ['quote' as const]),
    ...(m.event ? [] : [starredBy(m) ? 'unstar' as const : 'star' as const]),
    ...(m.text ? ['edit' as const, 'copy' as const] : []),
    ...(m.imageId || m.sticker?.url ? ['keep' as const] : []),
    ...(m.call && !props.mute ? ['call' as const] : []),
    ...(m.from === 'them' && props.isLastTurn && !props.mute && !m.call ? ['again' as const] : []),
    ...(m.from === 'me' && !props.mute ? ['rewind' as const] : []),
    ...(m.text && isUsable('notes') ? ['note' as const] : []),
    'remove',
    ...(props.isLast ? [] : ['removeAfter' as const]),
  ]
})
watch(open, () => { editing.value = false; mark() })
async function startEdit(): Promise<void> {
  text.value = props.message?.text ?? ''
  editing.value = true
  await nextTick()
  mark()
}
function save(): void {
  mark()
  emit('edit', text.value.trim())
}
</script>

<template>
  <BottomSheet v-model:open="open" :title="editing ? t('chat.message.edit') : `${t('chat.message.title')} · ${message ? formatTime(new Date(message.at)) : ''}`" :dirty="dirty" @save="save">
    <TextField v-if="editing" v-model="text" multiline :rows="5" :label="t('chat.message.text')" />
    <div v-else class="list">
      <CallLines v-if="message?.call?.lines?.length" :lines="message.call.lines" :name-of="nameOf" :label="t('chat.call.lines')" />
      <button v-for="a in actions" :key="a" type="button" class="row" :data-action="a" @click="a === 'edit' ? startEdit() : emit('act', a)">{{ t(`chat.message.${a}`) }}</button>
    </div>
    <template v-if="editing" #actions>
      <GlassButton block :disabled="!text.trim()" @click="save">{{ t('common.save') }}</GlassButton>
    </template>
  </BottomSheet>
</template>

<style scoped>
@layer features {
  .list { display: flex; flex-direction: column; padding-bottom: 8px; }
  .row { min-height: 46px; padding: 0 4px; text-align: start; font-size: 15px; border-bottom: 1px solid var(--hairline); }
  .row:last-child { border-bottom: 0; }
  .row[data-action^=remove] { color: var(--danger); }
  .row:hover { padding-inline-start: 10px; }
}
</style>
