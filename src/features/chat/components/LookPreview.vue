<script setup lang="ts">
// 裝扮頁上面的預覽：你和他說幾句話，用正在挑的樣子。
import { computed } from 'vue'
import { useI18n } from '@/core/i18n'
import { ChatBubble } from '@/ui'
import type { ChatLook } from '../looks'
import type { Face } from './ChatFace.vue'
import ChatRow from './ChatRow.vue'

/** 調字體大小時說明滑桿，其他時候放一般的對話，長短都有。 */
const props = defineProps<{ sizing: boolean; look: ChatLook; me?: Face; him?: Face }>()
const { t } = useI18n()
const say = (key: string): string => t(`chat.look.${props.sizing ? 'sample' : 'talk'}.${key}`)
const lines = computed(() => [
  { side: 'him' as const, text: say('first') },
  { side: 'me' as const, text: say('me') },
  { side: 'him' as const, text: say('last') },
])
</script>

<template>
  <div class="preview" :aria-label="t('chat.look.preview')" role="group">
    <ChatRow v-for="(l, i) in lines" :key="i" :side="l.side" :look="look" :face="l.side === 'me' ? me : him">
      <ChatBubble :role="l.side === 'me' ? 'user' : 'char'">{{ l.text }}</ChatBubble>
    </ChatRow>
  </div>
</template>

<style scoped>
@layer features {
  .preview { height: 100%; overflow-y: auto; scrollbar-width: none; display: flex; flex-direction: column; gap: 18px; padding: 22px 14px; }
  .preview::-webkit-scrollbar { display: none; }
}
</style>
