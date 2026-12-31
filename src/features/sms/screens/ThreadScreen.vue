<script setup lang="ts">
// 一段短信。像手機短信：只有文字，沒有頭像；拉黑時輸入框換成解除拉黑，通知號碼沒有輸入框。
import { computed, ref, shallowRef } from 'vue'
import { featureRoute } from '@/core/feature'
import { useI18n } from '@/core/i18n'
import { AppScreen, AsyncBlock, BlockedBar, ChatBubble, ChatComposer, EmptyState, GlassButton, Icon, TypingDots, showToast, useBack } from '@/ui'
import MessageSheet, { type SmsAction } from '../components/MessageSheet.vue'
import SmsLine from '../components/SmsLine.vue'
import ThreadNotice from '../components/ThreadNotice.vue'
import ThreadSheet from '../components/ThreadSheet.vue'
import { useThread } from '../composables/useThread'
import type { SmsMessage } from '../types'

const { t } = useI18n()
const back = useBack(() => '/app/sms/home')
const scroller = ref<HTMLElement | null>(null)
const { id, thread, every, side, messages, rows, newest, waiting, failure, loading, error, reload, act, send, block, clear, openChat, again } = useThread(scroller)
const draft = ref('')
const infoOpen = ref(false)
const menuOpen = ref(false)
const picked = shallowRef<SmsMessage>()
const lastMine = computed(() => messages.value.filter((m) => m.from === 'me').at(-1)?.id)
const redo = computed(() => !thread.value?.blockedAt && !thread.value?.notice && newest.value.includes(picked.value?.id ?? ''))

async function submit(): Promise<void> {
  const text = draft.value.trim()
  if (!text) return
  draft.value = ''
  if (!await send(text)) draft.value = text
}
function show(m: SmsMessage): void {
  picked.value = m
  menuOpen.value = true
}
async function copy(text: string): Promise<void> {
  try { await navigator.clipboard.writeText(text); showToast(t('sms.message.copied')) } catch { showToast(t('common.error'), 'error') }
}
function onAct(action: SmsAction): void {
  menuOpen.value = false
  const m = picked.value
  if (!m) return
  if (action === 'copy') void copy(m.text)
  else if (action === 'again') again(true)
  else void act((r) => r.removeMessages(id, [m.id]))
}
async function wipe(): Promise<void> { if (await clear()) await back() }
</script>

<template>
  <AppScreen screen="sms-thread" class="thread" feature="sms" :title="thread?.name ?? t('sms.title')" :scroll="false" bleed help="" back-to="/app/sms/home">
    <template #end>
      <GlassButton v-if="thread" variant="round" :aria-label="t('sms.more')" @click="infoOpen = true"><Icon name="more" /></GlassButton>
    </template>
    <AsyncBlock :loading="loading" :error="error" @retry="reload">
      <EmptyState v-if="!thread" :text="t('sms.missing')" />
      <div v-else ref="scroller" class="log" role="log" :aria-label="t('sms.log')">
        <template v-for="{ message: m, stamp } in rows" :key="m.id">
          <p v-if="stamp" class="stamp">{{ stamp }}</p>
          <SmsLine :message="m" :last="m.id === lastMine" @open="show(m)" />
        </template>
        <ChatBubble v-if="waiting" role="char"><TypingDots :label="t('sms.thread.typing')" /></ChatBubble>
        <ThreadNotice v-else-if="!thread.blockedAt && !thread.notice" :failure="failure" :unanswered="messages.at(-1)?.from === 'me'" @again="again()" />
      </div>
    </AsyncBlock>
    <template v-if="thread?.app" #bottom>
      <RouterLink class="go" data-act="open-app" :to="featureRoute(thread.app)">{{ t('sms.thread.open', { app: thread.name }) }}</RouterLink>
    </template>
    <template v-else-if="thread && !thread.notice" #bottom>
      <BlockedBar v-if="thread.blockedAt" class="foot" :text="t('sms.thread.shut')" :action="t('sms.unblock')" @free="block(false)" />
      <ChatComposer v-else v-model="draft" class="foot" :placeholder="t('sms.thread.placeholder')" :send-label="t('sms.thread.send')" @send="submit" />
    </template>
    <MessageSheet v-model:open="menuOpen" :message="picked" :redo="redo" @act="onAct" />
    <ThreadSheet v-if="thread" v-model:open="infoOpen" :thread="thread" :interval="every" :shut="!!side?.shutAt" :empty="!messages.length" @open-chat="openChat" @every="(h) => act((r) => r.setEvery(id, h))" @block="block" @clear="wipe" />
  </AppScreen>
</template>

<style scoped>
@layer features {
  .thread { max-width: 760px; margin-inline: auto; }
  /* 氣泡是卡片色，底要用套組的紙色；用 --read-bg 的話有些套組兩個同色，對方的氣泡會看不見。 */
  @container phone (max-width: 699px) { .thread { background: var(--pack-paper, var(--read-bg)); } }
  .log {
    height: 100%; padding: 8px var(--edge) 16px; display: flex; flex-direction: column; gap: 10px;
    overflow-y: auto; overscroll-behavior-y: contain; overflow-anchor: none; scrollbar-width: none;
  }
  .log::-webkit-scrollbar { display: none; }
  .log > :first-child { margin-top: auto; }
  .stamp { align-self: center; padding: 8px 0 2px; font-size: 12px; color: var(--text-soft); }
  .go { margin: 8px 20px 0; min-height: 44px; border-radius: 22px; border: 1px solid var(--ghost-border); background: var(--ghost-bg); display: flex; align-items: center; justify-content: center; font-size: 14px; color: inherit; text-decoration: none; }
  .foot { margin-top: 8px; }
}
</style>
