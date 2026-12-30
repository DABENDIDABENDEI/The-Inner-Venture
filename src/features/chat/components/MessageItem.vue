<script setup lang="ts">
// 一則訊息：文字、語音、圖片、表情包、分享卡、邀請或通話記錄，下面是他順手做的事和自動記下的事。點一下（或 Enter）打開操作。只有圖片或表情包時不畫氣泡。
import { computed } from 'vue'
import { useAssetUrl } from '@/core/assets'
import type { ChatLinkContext } from '@/core/feature'
import { formatTime, useI18n } from '@/core/i18n'
import { ChatBubble, Icon } from '@/ui'
import type { ChatLook } from '../looks'
import type { ShownQuote } from '../composables/useQuote'
import type { ChatMessage } from '../types'
import type { Face } from './ChatFace.vue'
import CallNote from './CallNote.vue'
import ChatRow from './ChatRow.vue'
import InviteCard from './InviteCard.vue'
import OwnCard from './OwnCard.vue'
import QuoteBlock from './QuoteBlock.vue'
import ShareCardView from './ShareCardView.vue'
import StepList from './StepList.vue'
import StickerImage from './StickerImage.vue'
import VoiceBubble from './VoiceBubble.vue'

/** name：群聊時寫在氣泡上面。speaker：做了事的是誰（群聊）。who：邀請卡上寫誰邀你。event：發生了什麼，寫成一行小字。quote：引用了哪一句。mark：剛跳到這一則，亮一下。live：還在寫，沒有操作可以選。context：給功能自己畫的卡片用。 */
const props = defineProps<{ message: ChatMessage; look: ChatLook; face?: Face; faceLabel?: string; read?: boolean; name?: string; speaker?: string; who?: string; shake?: boolean; event?: string; quote?: ShownQuote; mark?: boolean; live?: boolean; context?: ChatLinkContext }>()
const emit = defineEmits<{ open: []; face: []; poke: []; play: []; memory: []; answer: [yes: boolean]; jump: [] }>()
const { t } = useI18n()
const image = useAssetUrl(() => props.message.imageId)
const side = computed(() => (props.message.from === 'me' ? 'me' : 'him'))
const bare = computed(() => !!props.message.share?.invite || !!props.message.share?.view || (!props.quote && (!!props.message.sticker || (!!image.value && !props.message.text && !props.message.share))))
const did = computed(() => props.message.did?.join(t('chat.and')))
/** 正在選取文字時不要跳出操作。 */
function open(): void {
  if (!window.getSelection()?.toString()) emit('open')
}
</script>

<template>
  <ChatBubble v-if="event" role="system" :data-event="message.event?.kind">{{ event }}</ChatBubble>
  <StepList v-else-if="message.steps" :steps="message.steps" />
  <ChatRow v-else-if="message.text || message.imageId || message.sticker || message.share || message.call" :side="side" :look="look" :face="face" :label="faceLabel" :name="name" :shake="shake" @face="emit('face')" @poke="emit('poke')">
    <ChatBubble
      :role="side === 'me' ? 'user' : 'char'" :meta="read ? t('chat.read', { time: formatTime(new Date(message.at)) }) : undefined" class="msg" :class="{ bare, live }"
      :tabindex="live ? undefined : 0" :data-message="live ? undefined : message.id" :data-mark="mark || undefined" @click="open" @keydown.enter.self="open"
    >
      <QuoteBlock v-if="quote" :quote="quote" @jump="emit('jump')" />
      <InviteCard v-if="message.share?.invite" :card="message.share" :mine="side === 'me'" :face="face" :name="who" @answer="emit('answer', $event)" />
      <OwnCard v-else-if="message.share?.view" :card="message.share" :mine="side === 'me'" :context="context" />
      <ShareCardView v-else-if="message.share" :card="message.share" />
      <StickerImage v-if="message.sticker" :sticker="{ ...message.sticker, imageId: message.imageId }" class="sent" />
      <img v-else-if="message.imageId && image" :src="image" :alt="t('chat.image')" class="img">
      <span v-else-if="message.imageId">{{ t('chat.image') }}</span>
      <CallNote v-if="message.call" :call="message.call" :mine="side === 'me'" />
      <VoiceBubble v-if="message.voice" :id="message.id" :voice="message.voice" :text="message.text" :mine="side === 'me'" @play="emit('play')" @menu="emit('open')" />
      <span v-else-if="message.text">{{ message.text }}</span>
    </ChatBubble>
  </ChatRow>
  <ChatBubble v-if="did" role="system">{{ speaker ? t('chat.didBy', { name: speaker, what: did }) : t('chat.did', { what: did }) }}</ChatBubble>
  <ChatBubble v-if="message.kept?.length" role="system"><button type="button" class="kept" data-role="kept" @click="emit('memory')"><Icon name="bulb" :size="14" /><span>{{ message.kept.length > 1 ? t('chat.memory.keptMany', { n: message.kept.length }) : t('chat.memory.kept', { text: message.kept[0] }) }}</span></button></ChatBubble>
</template>

<style scoped>
@layer features {
  .msg { cursor: pointer; }
  .msg :deep([data-part=bubble]) { display: flex; flex-direction: column; justify-content: center; gap: 8px; }
  .img { display: block; max-width: 100%; max-height: 260px; border-radius: 12px; object-fit: contain; }
  .kept { position: relative; max-width: 100%; display: flex; align-items: center; gap: 5px; font: inherit; color: inherit; }
  .kept::after { content: ''; position: absolute; inset: -12px 0; }
  .kept span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .sent { width: 128px; height: 128px; }
  .msg[data-mark] :deep([data-part=bubble]) { animation: found 1.6s ease-out; }
  @keyframes found { 0%, 45% { outline: 3px solid var(--accent); outline-offset: 2px; } 100% { outline: 3px solid transparent; outline-offset: 2px; } }
  .bare.bare.bare :deep([data-part=bubble]) { padding: 0; border: 0; background: none; box-shadow: none; }
  .bare.bare.bare :deep([data-part=bubble])::before, .bare.bare.bare :deep([data-part=bubble])::after { display: none; }
}
</style>
