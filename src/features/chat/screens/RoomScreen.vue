<script setup lang="ts">
// 聊天室：依日期分段的氣泡、他正在輸入、底部輸入列。
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from '@/core/i18n'
import { AppScreen, AsyncBlock, AvatarBlob, ChatBubble, ChatComposer, GlassButton, Icon, showToast } from '@/ui'
import TypingDots from '../components/TypingDots.vue'
import { useChatRoom } from '../composables/useChatRoom'
import type { ChatMessage } from '../types'

const { t } = useI18n()
const route = useRoute()
const scroller = ref<HTMLElement | null>(null)
const { contact, messages, loading, error, typing, reload, send } = useChatRoom(String(route.query.id ?? 'him'), scroller)
const draft = ref('')
const groups = computed(() => {
  const out: { day: string; items: ChatMessage[] }[] = []
  for (const msg of messages.value) {
    const last = out.at(-1)
    if (last && last.day === msg.day) last.items.push(msg)
    else out.push({ day: msg.day, items: [msg] })
  }
  return out
})
function submit(): void {
  const text = draft.value
  draft.value = ''
  void send(text)
}
const meta = (m: ChatMessage): string => (m.from === 'me' && m.state === 'read' ? t('chat.read', { time: m.time }) : m.time)
</script>

<template>
  <AppScreen screen="chat-room" feature="chat" :title="contact?.name ?? ''" :scroll="false" back-to="/app/chat/home">
    <template #end>
      <GlassButton variant="round" :aria-label="t('chat.more')" @click="showToast(t('chat.soon'))"><Icon name="more" :stroke-width="2.8" /></GlassButton>
    </template>
    <template #top>
      <div v-if="contact" class="who"><AvatarBlob :seed="contact.seed" :asset-id="contact.avatarId" :size="28" shape="round" /><span>{{ contact.status }}</span></div>
    </template>
    <AsyncBlock :loading="loading" :error="error" @retry="reload">
      <div ref="scroller" class="log" role="log" :aria-label="t('chat.log')">
        <section v-for="g in groups" :key="g.day" class="day">
          <ChatBubble role="system">{{ g.day }}</ChatBubble>
          <ChatBubble v-for="m in g.items" :key="m.id" :role="m.from === 'me' ? 'user' : 'char'" :meta="meta(m)">{{ m.text }}</ChatBubble>
        </section>
        <TypingDots v-if="typing && contact" :name="contact.name" />
      </div>
    </AsyncBlock>
    <template #bottom>
      <div class="bottom">
        <GlassButton variant="round" :aria-label="t('chat.plus')" @click="showToast(t('chat.soon'))"><Icon name="plus" /></GlassButton>
        <ChatComposer v-model="draft" class="composer" :placeholder="t('chat.placeholder')" :send-label="t('chat.send')" @send="submit" />
      </div>
    </template>
  </AppScreen>
</template>

<style scoped>
@layer features {
  .who { margin-top: 6px; display: flex; align-items: center; justify-content: center; gap: 8px; font-size: 11.5px; opacity: 0.85; }
  .log { height: 100%; overflow-y: auto; overscroll-behavior-y: contain; scrollbar-width: none; display: flex; flex-direction: column; gap: 10px; padding-bottom: 12px; }
  .log::-webkit-scrollbar { display: none; }
  .day { display: flex; flex-direction: column; gap: 10px; }
  .bottom { margin-top: 8px; display: flex; align-items: flex-end; gap: 8px; }
  .composer { flex: 1; min-width: 0; }
}
</style>
