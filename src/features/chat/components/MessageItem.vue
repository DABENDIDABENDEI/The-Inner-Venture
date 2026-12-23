<script setup lang="ts">
// 一則訊息：文字、圖片或分享卡，下面是時間和他順手做的事。點一下（或 Enter）打開操作。
import { computed } from 'vue'
import { useAssetUrl } from '@/core/assets'
import { formatTime, useI18n } from '@/core/i18n'
import { ChatBubble } from '@/ui'
import type { ChatMessage } from '../types'
import ShareCardView from './ShareCardView.vue'

const props = defineProps<{ message: ChatMessage; last?: boolean }>()
const emit = defineEmits<{ open: [] }>()
const { t } = useI18n()
const image = useAssetUrl(() => props.message.imageId)
const time = computed(() => formatTime(new Date(props.message.at)))
const meta = computed(() => {
  const m = props.message
  if (m.from === 'me' && m.state === 'read') return t('chat.read', { time: time.value })
  return m.from === 'me' || props.last ? time.value : undefined
})
/** 正在選取文字時不要跳出操作。 */
function open(): void {
  if (!window.getSelection()?.toString()) emit('open')
}
</script>

<template>
  <ChatBubble
    v-if="message.text || message.imageId || message.share" :role="message.from === 'me' ? 'user' : 'char'" :meta="meta" class="msg"
    tabindex="0" :data-message="message.id" @click="open" @keydown.enter.self="open"
  >
    <ShareCardView v-if="message.share" :card="message.share" />
    <img v-if="message.imageId && image" :src="image" :alt="t('chat.image')" class="img">
    <span v-else-if="message.imageId">{{ t('chat.image') }}</span>
    <span v-if="message.text">{{ message.text }}</span>
  </ChatBubble>
  <ChatBubble v-if="message.did?.length" role="system">{{ t('chat.did', { what: message.did.join(t('chat.and')) }) }}</ChatBubble>
</template>

<style scoped>
@layer features {
  .msg { cursor: pointer; }
  .msg :deep([data-part=bubble]) { display: flex; flex-direction: column; gap: 8px; }
  .img { display: block; max-width: 100%; max-height: 260px; border-radius: 12px; object-fit: contain; }
}
</style>
