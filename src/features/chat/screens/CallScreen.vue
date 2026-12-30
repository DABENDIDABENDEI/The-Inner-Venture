<script setup lang="ts">
// 語音通話。?dial=1 是打給他；沒有正在進行的通話時回到聊天。離開這裡通話不會斷，會縮成畫面上方的小時間。
import { computed, onMounted, ref, shallowRef, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { featureRoute } from '@/core/feature'
import { useI18n } from '@/core/i18n'
import { canHear } from '@/core/voice'
import { AvatarBlob, Icon, showToast, useBack } from '@/ui'
import CallStage from '../components/CallStage.vue'
import { again, dial, hangUp, setMute, setSilent, tell } from '../logic/call/session'
import { now } from '../logic/call/state'

const { t } = useI18n()
const router = useRouter()
const { query } = useRoute()
const id = String(query.id ?? '')
const leave = useBack(() => `/app/chat/room?id=${encodeURIComponent(id)}`)
const talking = computed(() => now.value?.phase === 'talking')
const typing = ref(!canHear())
const draft = ref('')
/** 麥克風、他的聲音、API 出問題時說清楚，最後一種可以再試一次。 */
const problem = computed(() => {
  const f = now.value?.failure
  if (!f) return ''
  return f.startsWith('api.') ? t(`chat.failure.${f.slice(4)}`) : t(`chat.call.failure.${f === 'voice' ? 'voice' : 'ear'}`)
})
const retry = computed(() => talking.value && !!now.value?.failure?.startsWith('api.'))
const last = computed(() => now.value?.did.at(-1))
/** 背景的顏色跟著他；群通話跟著正在說話的那位，沒人說話時留在剛剛那位。 */
const wash = shallowRef<{ id: string; seed: number; avatarId?: string }>()
watch(() => [now.value?.chatId, now.value?.speaker], () => {
  const call = now.value
  if (!call) return
  const seats = call.seats ?? []
  wash.value = seats.find((s) => s.id === (call.speaker ?? wash.value?.id ?? call.caller)) ?? seats[0] ?? call.contact
}, { immediate: true })
function say(): void {
  tell(draft.value)
  draft.value = ''
}
onMounted(async () => {
  if (query.dial) {
    const on = now.value ? now.value.chatId === id : await dial(id)
    if (!on) showToast(t(now.value ? 'chat.call.busy' : 'chat.call.cannot'), 'error')
    return router.replace(featureRoute('chat', on ? 'call' : 'room', { id }))
  }
  if (!now.value) await leave()
})
watch(now, (call) => { if (!call && !query.dial) void leave() })
watch(() => now.value?.failure, (f) => { if (f?.startsWith('ear.')) typing.value = true })
</script>

<template>
  <section class="call" data-screen="chat-call" data-feature="chat" :data-phase="now?.phase">
    <div class="back" aria-hidden="true"><Transition name="mist"><AvatarBlob v-if="wash" :key="wash.id" class="wash" :seed="wash.seed" :asset-id="wash.avatarId" :size="560" shape="round" /></Transition></div>
    <header class="top">
      <button type="button" class="tap" data-back :aria-label="t('chat.call.shrink')" @click="leave()"><Icon name="down" :size="24" /></button>
      <span>{{ t(now?.seats ? 'chat.call.titleGroup' : 'chat.call.title') }}</span>
      <button type="button" class="tap" :aria-label="t('chat.call.type')" :aria-pressed="typing" :disabled="!talking" @click="typing = !typing"><Icon name="chat" :size="21" /></button>
    </header>
    <CallStage />
    <p v-if="last" class="note" data-part="call-did"><Icon name="check" :size="14" />{{ last }}</p>
    <p v-if="problem" class="note" role="alert">{{ problem }}<button v-if="retry" type="button" @click="again">{{ t('common.retry') }}</button></p>
    <form v-if="typing && talking" class="write" @submit.prevent="say">
      <input v-model="draft" :placeholder="t('chat.call.ask')" :aria-label="t('chat.call.ask')" enterkeyhint="send">
      <button type="submit" :disabled="!draft.trim()" :aria-label="t('chat.send')"><Icon name="send" :size="19" /></button>
    </form>
    <footer v-if="now" class="keys">
      <button type="button" class="key" data-act="mute" :aria-pressed="now.mute" :disabled="!talking || !canHear()" @click="setMute(!now.mute)">
        <span class="disc"><Icon :name="now.mute ? 'mic-off' : 'mic'" :size="26" /></span>{{ t(now.mute ? 'chat.call.unmute' : 'chat.call.mute') }}
      </button>
      <button type="button" class="key" data-act="hangup" :disabled="now.phase === 'over'" @click="hangUp()"><span class="disc"><Icon name="call-end" :size="31" /></span>{{ t('chat.call.hangUp') }}</button>
      <button type="button" class="key" data-act="silent" :aria-pressed="now.silent" :disabled="!talking" @click="setSilent(!now.silent)">
        <span class="disc"><Icon :name="now.silent ? 'volume-off' : 'volume'" :size="26" /></span>{{ t(now.silent ? 'chat.call.unsilent' : 'chat.call.silent') }}
      </button>
    </footer>
  </section>
</template>

<style scoped>
@layer features {
  .call { position: relative; height: 100%; overflow: hidden; isolation: isolate; display: flex; flex-direction: column; container: call / size; color: var(--call-ink); background: rgb(var(--call-shade-rgb)); text-shadow: none; padding: var(--screen-top) 0 max(18px, var(--safe-bottom)); }
  .back { position: absolute; z-index: -1; inset: 0; overflow: hidden; }
  .wash { position: absolute; left: 50%; top: 34%; translate: -50% -50%; scale: 2.1; filter: blur(46px) saturate(1.25); opacity: 0.75; animation: drift 18s ease-in-out infinite alternate; }
  .mist-enter-active, .mist-leave-active { transition: opacity 1.1s ease; }
  .mist-enter-from, .mist-leave-to { opacity: 0; }
  .back::after { content: ''; position: absolute; inset: 0; background: linear-gradient(rgb(var(--call-shade-rgb) / 0.42), rgb(var(--call-shade-rgb) / 0.58) 45%, rgb(var(--call-shade-rgb) / 0.86)); }
  .top { flex: none; height: 50px; padding: 0 10px; display: flex; align-items: center; justify-content: space-between; font-size: 15px; }
  .tap { width: 44px; height: 44px; display: grid; place-items: center; border-radius: 50%; color: inherit; }
  .tap:disabled { opacity: 0.35; }
  .tap[aria-pressed='true']:enabled { background: rgb(var(--call-ink-rgb) / 0.18); }
  .note { flex: none; align-self: center; max-width: calc(100% - 40px); margin: 0 0 10px; padding: 8px 14px; display: flex; align-items: center; gap: 7px; border-radius: 16px; background: rgb(var(--call-ink-rgb) / 0.13); font-size: 13px; line-height: 1.5; }
  .note svg { flex: none; }
  .note button { position: relative; flex: none; padding: 2px 4px; color: inherit; font-weight: 600; text-decoration: underline; text-underline-offset: 3px; }
  .note button::after { content: ''; position: absolute; inset: -11px -6px; }
  .write { flex: none; width: min(100% - 32px, 560px); align-self: center; margin-bottom: 14px; display: flex; align-items: center; padding: 3px 4px 3px 16px; border-radius: 24px; background: rgb(var(--call-ink-rgb) / 0.16); }
  .write input { flex: 1; min-width: 0; height: 40px; border: 0; outline: none; background: none; color: inherit; font-size: 16px; }
  .write:focus-within { box-shadow: 0 0 0 1.5px rgb(var(--call-ink-rgb) / 0.55); }
  .write input::placeholder { color: rgb(var(--call-ink-rgb) / 0.62); }
  .write button { width: 40px; height: 40px; display: grid; place-items: center; border-radius: 50%; color: inherit; }
  .write button:disabled { opacity: 0.4; }
  .keys { flex: none; display: grid; grid-template-columns: repeat(3, minmax(76px, 104px)); justify-content: center; align-items: end; gap: 8px; padding-top: 6px; }
  .key { display: grid; justify-items: center; gap: 8px; color: inherit; font-size: 12.5px; line-height: 1.4; }
  .disc { width: 62px; height: 62px; border-radius: 50%; display: grid; place-items: center; background: rgb(var(--call-ink-rgb) / 0.17); transition: background 0.2s, scale 0.15s, opacity 0.2s; }
  .key:active:enabled .disc { scale: 0.92; }
  .key:disabled .disc { opacity: 0.4; }
  .key[aria-pressed='true'] .disc { background: var(--call-ink); color: rgb(var(--call-shade-rgb)); }
  [data-act='hangup'] .disc { width: 70px; height: 70px; background: var(--call-end); }
  @container call (max-height: 460px) { .disc { width: 46px; height: 46px; } [data-act='hangup'] .disc { width: 52px; height: 52px; } .key { gap: 3px; } .top { height: 44px; } }
  @keyframes drift { from { rotate: -8deg; } to { rotate: 14deg; translate: -44% -54%; } }
  @media (prefers-reduced-motion: reduce) { .wash { animation: none; } }
}
</style>
