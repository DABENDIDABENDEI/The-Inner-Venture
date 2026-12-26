<script setup lang="ts">
// 聊天室：依日期分段的氣泡、他正在輸入（邊寫邊出現）、底部輸入列。
import { computed, ref, watch } from 'vue'
import { aiReady } from '@/core/ai'
import type { ShareCard } from '@/core/feature'
import { featureRoute } from '@/core/feature'
import { useI18n } from '@/core/i18n'
import { callMe } from '@/core/identity'
import { AppScreen, AsyncBlock, AvatarBlob, ChatBubble, ChatComposer, EmptyState, GlassButton, Icon, IdentitySheet } from '@/ui'
import MessageItem from '../components/MessageItem.vue'
import MessageSheet from '../components/MessageSheet.vue'
import PlusSheet from '../components/PlusSheet.vue'
import RoomNotice from '../components/RoomNotice.vue'
import TypingDots from '../components/TypingDots.vue'
import { useChatRoom } from '../composables/useChatRoom'
import { useMyFace } from '../composables/useMyFace'
import { useMessageMenu } from '../composables/useMessageMenu'
import { dayLabel, groupByDay } from '../logic/bubbles'
import { greetingsOf } from '../logic/cards'

const { t } = useI18n()
const scroller = ref<HTMLElement | null>(null)
const room = useChatRoom(scroller)
const { id, contact, messages, loading, error, writing, failure, reload, act, send, again, stop } = room
const { me, choosing, become } = useMyFace(contact)
const menu = useMessageMenu(room)
const { open: menuOpen, message: picked, isLast, isLastTurn } = menu
const draft = ref('')
const plus = ref(false)
const greetings = ref<string[]>([])
const words = computed(() => ({ today: t('chat.today'), yesterday: t('chat.yesterday') }))
const groups = computed(() => groupByDay(messages.value))
const context = computed(() => ({ chatId: id.value, characterId: contact.value?.characterId, personaId: me.value?.id, charName: contact.value?.name ?? '', userName: callMe(me.value) }))
const swappable = computed(() => messages.value.length === 1 && messages.value[0].from === 'them' && greetings.value.length > 1)
watch(() => contact.value?.characterId, async (card) => { greetings.value = await greetingsOf(card).catch(() => []) })

async function submit(): Promise<void> {
  const text = draft.value.trim()
  if (!text) return
  draft.value = ''
  if (!await send({ text })) draft.value = text
}
function share(card: ShareCard): void {
  plus.value = false
  void send({ text: '', share: card })
}
async function image({ id: imageId, release }: { id: string; release: () => void }): Promise<void> {
  plus.value = false
  await send({ text: '', imageId })
  release()
}
function speak(): void {
  plus.value = false
  void again()
}
/** 還沒開始聊時，輪流換下一句開場白。 */
let turn = 0
function swap(): void {
  turn = (turn + 1) % greetings.value.length
  void act((r) => r.setGreeting(id.value, greetings.value[turn]))
}
</script>

<template>
  <AppScreen screen="chat-room" feature="chat" :title="contact?.name ?? ''" :sub="writing ? t('chat.typingNow') : contact?.status" :scroll="false" back-to="/app/chat/home">
    <template #end>
      <div v-if="contact" class="actions">
        <button v-if="me" type="button" class="face" data-role="me" :aria-label="t('chat.me.open', { name: me.name })" @click="choosing = true"><AvatarBlob :seed="me.seed" :size="30" shape="round" /></button>
        <RouterLink :to="featureRoute('chat', 'settings', { id })" data-part="button" data-state="round" :aria-label="t('chat.more')"><Icon name="more" :stroke-width="2.8" /></RouterLink>
      </div>
    </template>
    <template #lead><AvatarBlob v-if="contact" :seed="contact.seed" :asset-id="contact.avatarId" :size="30" shape="round" class="who" /></template>
    <AsyncBlock :loading="loading" :error="error" @retry="reload">
      <EmptyState v-if="!contact" :text="t('chat.missing')" />
      <div v-else ref="scroller" class="log" role="log" :aria-label="t('chat.log')">
        <section v-for="g in groups" :key="g.day" class="day">
          <ChatBubble role="system">{{ dayLabel(g.day, words) }}</ChatBubble>
          <MessageItem v-for="(m, i) in g.items" :key="m.id" :message="m" :last="!g.items[i + 1]?.turn || g.items[i + 1]?.turn !== m.turn" @open="menu.show(m)" />
        </section>
        <ChatBubble v-for="(line, i) in writing?.bubbles" :key="i" role="char">{{ line }}</ChatBubble>
        <TypingDots v-if="writing" :name="contact.name" />
        <RoomNotice v-else :failure="failure" :ready="aiReady" :waiting="messages.at(-1)?.from === 'me'" :swappable="swappable" @again="again()" @swap="swap" />
      </div>
    </AsyncBlock>
    <template #bottom>
      <div v-if="contact" class="bottom">
        <GlassButton v-if="writing" variant="round" :aria-label="t('chat.stop')" data-role="stop" @click="stop"><Icon name="close" /></GlassButton>
        <GlassButton v-else variant="round" :aria-label="t('chat.plus')" @click="plus = true"><Icon name="plus" /></GlassButton>
        <ChatComposer v-model="draft" class="composer" :placeholder="t('chat.placeholder')" :send-label="t('chat.send')" @send="submit" />
      </div>
    </template>
    <PlusSheet v-model:open="plus" :context="context" @share="share" @image="image" @speak="speak" />
    <IdentitySheet v-model:open="choosing" :current="me?.id" :hint="t('chat.me.hint')" @pick="become" />
    <MessageSheet v-model:open="menuOpen" :message="picked" :is-last="isLast" :is-last-turn="isLastTurn" @act="menu.onAct" @edit="menu.onEdit" />
  </AppScreen>
</template>

<style scoped>
@layer features {
  .actions { display: flex; align-items: center; justify-content: flex-end; gap: 8px; }
  .face { position: relative; width: var(--tap-size); height: var(--tap-size); display: grid; place-items: center; border-radius: 50%; }
  .face::after { content: ''; position: absolute; inset: -6px -4px; }
  .face:hover { opacity: 0.8; }
  .who { margin-inline-end: 4px; }
  .log { height: 100%; overflow-y: auto; overscroll-behavior-y: contain; scrollbar-width: none; display: flex; flex-direction: column; gap: 10px; padding-bottom: 12px; }
  .log::-webkit-scrollbar { display: none; }
  .day { display: flex; flex-direction: column; gap: 10px; }
  .bottom { margin-top: 8px; display: flex; align-items: flex-end; gap: 8px; }
  .composer { flex: 1; min-width: 0; }
}
</style>
