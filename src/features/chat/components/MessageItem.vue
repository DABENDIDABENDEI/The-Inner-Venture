<script setup lang="ts">
// 一則訊息：文字、圖片或分享卡，下面是他順手做的事。點一下（或 Enter）打開操作。只有圖片時不畫氣泡。
import { computed } from 'vue'
import { useAssetUrl } from '@/core/assets'
import { formatTime, useI18n } from '@/core/i18n'
import { ChatBubble } from '@/ui'
import type { ChatLook } from '../looks'
import type { ChatMessage } from '../types'
import ChatRow, { type Face } from './ChatRow.vue'
import ShareCardView from './ShareCardView.vue'

const props = defineProps<{ message: ChatMessage; look: ChatLook; face?: Face; faceLabel?: string; read?: boolean }>()
const emit = defineEmits<{ open: []; face: [] }>()
const { t } = useI18n()
const image = useAssetUrl(() => props.message.imageId)
const side = computed(() => (props.message.from === 'me' ? 'me' : 'him'))
const bare = computed(() => !!image.value && !props.message.text && !props.message.share)
/** 正在選取文字時不要跳出操作。 */
function open(): void {
  if (!window.getSelection()?.toString()) emit('open')
}
</script>

<template>
  <ChatRow v-if="message.text || message.imageId || message.share" :side="side" :look="look" :face="face" :label="faceLabel" @face="emit('face')">
    <ChatBubble
      :role="side === 'me' ? 'user' : 'char'" :meta="read ? t('chat.read', { time: formatTime(new Date(message.at)) }) : undefined" class="msg" :class="{ bare }"
      tabindex="0" :data-message="message.id" @click="open" @keydown.enter.self="open"
    >
      <ShareCardView v-if="message.share" :card="message.share" />
      <img v-if="message.imageId && image" :src="image" :alt="t('chat.image')" class="img">
      <span v-else-if="message.imageId">{{ t('chat.image') }}</span>
      <span v-if="message.text">{{ message.text }}</span>
    </ChatBubble>
  </ChatRow>
  <ChatBubble v-if="message.did?.length" role="system">{{ t('chat.did', { what: message.did.join(t('chat.and')) }) }}</ChatBubble>
</template>

<style scoped>
@layer features {
  .msg { cursor: pointer; }
  .msg :deep([data-part=bubble]) { display: flex; flex-direction: column; justify-content: center; gap: 8px; }
  .img { display: block; max-width: 100%; max-height: 260px; border-radius: 12px; object-fit: contain; }
  .bare.bare.bare :deep([data-part=bubble]) { padding: 0; border: 0; background: none; box-shadow: none; }
  .bare.bare.bare :deep([data-part=bubble])::before, .bare.bare.bare :deep([data-part=bubble])::after { display: none; }
}
</style>
