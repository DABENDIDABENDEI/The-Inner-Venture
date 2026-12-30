<script setup lang="ts">
// 他手機裡的一個 App。沒解鎖就回到鎖屏；底部那條橫線一次回到桌面。
import { computed, onMounted, onUnmounted, type Component } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { featureRoute, loadRepo, type ShareCard } from '@/core/feature'
import { useI18n } from '@/core/i18n'
import { AsyncBlock, showToast, useBack } from '@/ui'
import AlbumView from '../components/AlbumView.vue'
import BrowserView from '../components/BrowserView.vue'
import CallsView from '../components/CallsView.vue'
import ChatsView from '../components/ChatsView.vue'
import MemoView from '../components/MemoView.vue'
import MusicView from '../components/MusicView.vue'
import PhoneFrame from '../components/PhoneFrame.vue'
import UsageView from '../components/UsageView.vue'
import WalletView from '../components/WalletView.vue'
import { useAppData } from '../composables/useAppData'
import { useFind } from '../composables/useFind'
import { origin, pushIn, takeEntrance } from '../composables/useOrigin'
import { providePeek } from '../composables/usePeek'
import { lookOf, usePhone } from '../composables/usePhone'
import { answerAs } from '../logic/reply'
import { phoneRepo } from '../logic/refresh'
import { begin, confess, hold, letGo, openApp, openedPhone, saw, sentAs } from '../logic/session'
import type { HisAppData, HisAppId } from '../types'

const VIEWS: Record<HisAppId, Component> = { memo: MemoView, wallet: WalletView, usage: UsageView, calls: CallsView, chats: ChatsView, browser: BrowserView, album: AlbumView, music: MusicView }
const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const owner = String(route.query.with ?? '') || openedPhone.value
const app = String(route.query.id) in VIEWS ? String(route.query.id) as HisAppId : 'memo'
const item = String(route.query.item ?? '')
const entrance = takeEntrance()
const home = (): object => featureRoute('his-phone', 'phone', { with: owner })
const back = useBack(() => router.resolve(home()).fullPath)
const { held, load: reread } = usePhone(owner)
const { data, loading, error, load } = useAppData(owner, app)
const find = useFind(owner, reread)
/** 看圖時整個畫面是黑的，看一則備忘錄時是紙的顏色。 */
const dark = computed(() => app === 'album' && !!item)
const ground = computed(() => (dark.value ? 'black' : app === 'memo' && item ? 'paper' : undefined))

/** 從桌面走了幾步，就退幾步。 */
async function toHome(): Promise<void> {
  const deep = Number(window.history.state?.deep ?? 0)
  if (deep && Number(window.history.state?.position ?? 0) >= deep) router.go(-deep)
  else await router.replace(home())
}
function open(next: string): void {
  // 看圖時左右翻，不要一張佔一頁。
  const to = { ...featureRoute('his-phone', 'app', { with: owner, id: app, item: next }), state: { deep: Number(window.history.state?.deep ?? 1) + (item ? 0 : 1) } }
  if (!item) pushIn()
  void (item ? router.replace(to) : router.push(to))
}
async function ask(title: string, note: string | undefined, text: string): Promise<void> {
  try {
    const chat = await loadRepo<{ shareTo(id: string, card: ShareCard): Promise<string> }>('chat')
    const id = await chat.shareTo(owner, { title, note, text, link: { feature: 'his-phone', screen: 'phone', query: { with: owner } } })
    await confess(owner)
    await router.push(featureRoute('chat', 'room', { id, ask: '1' }))
  } catch { showToast(t('common.error'), 'error') }
}
async function send(chatId: string, text: string): Promise<boolean> {
  try {
    const repo = await phoneRepo()
    await repo.addLine(owner, chatId, text, true)
    await load()
    const chat = (data.value as HisAppData['chats']).logs.find((c) => c.id === chatId)
    if (!chat) return false
    sentAs(owner, t('his-phone.seen.sent', { name: chat.name, text }))
    const reply = await answerAs(owner, chat)
    if (reply) await repo.addLine(owner, chatId, reply, false)
    await load()
  } catch { showToast(t('his-phone.chats.failed'), 'error') }
  return true
}
providePeek({
  owner: computed(() => held.value?.owner), item: computed(() => item), secrets: computed(() => held.value?.phone.secrets ?? []),
  open, saw: (what) => saw(owner, what), find: (secret, what) => { void find(secret, what) }, ask: (...args) => { void ask(...args) }, send,
})

onMounted(() => {
  hold()
  if (!owner || openedPhone.value !== owner) return router.replace(owner ? home() : '/app/his-phone/home')
  begin(owner)
  openApp(owner, app)
})
onUnmounted(letGo)
</script>

<template>
  <PhoneFrame
    :id="owner" :screen="`his-phone-${app}`" :look="held?.phone.look ?? lookOf(owner)" clock :ink="dark ? 'wall' : 'app'" :data-enter="entrance" :style="{ '--from': origin }"
    :back-label="t('common.back')" :home-label="t('his-phone.toHome')" @back="back()" @home="toHome"
  >
    <template #under><div class="under" :data-ground="ground" /></template>
    <div class="app-body">
      <AsyncBlock :loading="loading" :error="error" @retry="load"><component :is="VIEWS[app]" v-if="data" :data="data" /></AsyncBlock>
    </div>
  </PhoneFrame>
</template>

<style scoped>
@layer features {
  .under { position: absolute; inset: 0; z-index: 1; background: var(--his-page); transform-origin: var(--from); }
  .under[data-ground='black'] { background: rgb(var(--his-shade-rgb)); }
  .under[data-ground='paper'] { background: var(--his-paper); }
  .app-body { height: 100%; }
  [data-enter='zoom'] .under { animation: grow 0.34s cubic-bezier(.2, .85, .25, 1); }
  [data-enter='zoom'] .app-body { transform-origin: var(--from); animation: bloom 0.34s cubic-bezier(.2, .85, .25, 1); }
  [data-enter='push'] .app-body { animation: slide 0.28s cubic-bezier(.2, .85, .25, 1); }
  @keyframes grow { from { transform: scale(0.12); border-radius: 90px; opacity: 0.6; } }
  @keyframes bloom { from { transform: scale(0.3); opacity: 0; } }
  @keyframes slide { from { transform: translateX(34%); opacity: 0; } }
  @media (prefers-reduced-motion: reduce) { .under, .app-body { animation: none; } }
}
</style>
