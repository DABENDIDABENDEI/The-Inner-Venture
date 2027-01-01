<script setup lang="ts">
// 一則短信；拉黑、解除拉黑是中間的一行小字。點一下（或 Enter）打開操作。
import { computed } from 'vue'
import { useI18n, joined } from '@/core/i18n'
import { ChatBubble } from '@/ui'
import type { SmsMessage } from '../types'

const props = defineProps<{ message: SmsMessage; last?: boolean }>()
const emit = defineEmits<{ open: [] }>()
const { t } = useI18n()
/** 已送達、已讀只寫在你最後那則下面。 */
const meta = computed(() => {
  if (props.message.held) return t('sms.thread.held')
  return props.last ? t(`sms.thread.${props.message.state === 'read' ? 'read' : 'sent'}`) : undefined
})
/** 正在選取文字時不要跳出操作。 */
function open(): void {
  if (!window.getSelection()?.toString()) emit('open')
}
</script>

<template>
  <ChatBubble v-if="message.from === 'event'" role="system" :data-message="message.id">{{ t(`sms.event.${message.text}`) }}</ChatBubble>
  <ChatBubble
    v-else :role="message.from === 'me' ? 'user' : 'char'" :meta="meta" class="msg" :class="{ held: message.held }"
    tabindex="0" :data-message="message.id" @click="open" @keydown.enter.self="open"
  >{{ message.text }}</ChatBubble>
  <ChatBubble v-if="message.did?.length" role="system">{{ joined(message.did, 'semi') }}</ChatBubble>
</template>

<style scoped>
@layer features {
  .msg { cursor: pointer; }
  .held :deep([data-part=bubble]) { border-style: dashed; opacity: 0.8; }
}
</style>
