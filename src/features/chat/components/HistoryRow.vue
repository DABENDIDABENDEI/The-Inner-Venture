<script setup lang="ts">
// 聊天記錄裡的一則：誰、什麼時候、說了什麼，找到的字標出來；點了回到聊天裡的那一句。
import { computed } from 'vue'
import { useI18n } from '@/core/i18n'
import { Icon } from '@/ui'
import { markWords, wordsOf } from '../logic/history'
import type { ChatMessage } from '../types'
import ChatFace, { type Face } from './ChatFace.vue'
import MessagePic from './MessagePic.vue'
import StickerImage from './StickerImage.vue'

const props = defineProps<{ message: ChatMessage; name: string; face?: Face; time: string; q: string; starred: string }>()
defineEmits<{ open: [] }>()
const { t } = useI18n()
const parts = computed(() => markWords(wordsOf(props.message), props.q))
</script>

<template>
  <button type="button" class="hit" :data-hit="message.id" @click="$emit('open')">
    <ChatFace :face="face" :size="42" />
    <span class="said">
      <span class="top"><b>{{ name }}</b><time>{{ time }}</time></span>
      <span class="words"><template v-for="(p, i) in parts" :key="i"><mark v-if="p.hit">{{ p.text }}</mark><template v-else>{{ p.text }}</template></template></span>
      <span v-if="starred" class="star"><Icon name="star" :size="13" />{{ t('chat.history.by', { names: starred }) }}</span>
    </span>
    <StickerImage v-if="message.sticker" :sticker="{ ...message.sticker, imageId: message.imageId }" class="thumb" />
    <MessagePic v-else-if="message.imageId" :id="message.imageId" class="thumb" />
  </button>
</template>

<style scoped>
@layer features {
  .hit { position: relative; width: 100%; min-height: 70px; padding: 13px 0; display: flex; align-items: flex-start; gap: 12px; text-align: start; color: inherit; }
  .hit + .hit::before { content: ''; position: absolute; top: 0; left: 54px; right: 0; height: 1px; background: var(--hairline); }
  .hit:active { opacity: 0.7; }
  .hit :deep([data-part='avatar']) { border: 0; box-shadow: none; }
  .said { flex: 1; min-width: 0; display: grid; gap: 3px; }
  .top { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; font-size: 13.5px; color: var(--text-soft); }
  .top b { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-weight: 500; }
  time { flex: none; font-size: 12.5px; }
  .words { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 3; overflow: hidden; font-size: 15.5px; line-height: 1.55; white-space: pre-line; overflow-wrap: anywhere; }
  mark { color: var(--accent); background: none; font-weight: 600; }
  .star { display: flex; align-items: center; gap: 5px; margin-top: 2px; font-size: 12.5px; color: var(--accent); }
  .star svg { fill: currentColor; }
  .thumb { flex: none; width: 54px; height: 54px; border-radius: 10px; object-fit: cover; }
}
</style>
