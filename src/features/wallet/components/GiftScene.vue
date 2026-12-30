<script setup lang="ts">
// 禮物：點盒子，晃一下、蓋子飛開、東西升起來，下面是他手寫的小卡。拆過的、你送他的，直接看到東西和卡片。
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { featureRoute, isUsable, loadRepo, type ShareCard } from '@/core/feature'
import { formatDateTime, useI18n } from '@/core/i18n'
import { penOf, sheetFor } from '@/core/paper'
import { GiftArt, GlassButton, PaperSheet } from '@/ui'
import type { Face } from '../composables/useWallet'
import { canTake, payerOf } from '../logic/deals'
import { answer } from '../logic/flow'
import { giftCard } from '../logic/words'
import type { Deal } from '../types'
import GiftBox from './GiftBox.vue'
import SceneLayer from './SceneLayer.vue'
import SparkBurst from './SparkBurst.vue'

const open = defineModel<boolean>('open', { required: true })
const props = defineProps<{ deal: Deal; faceOf: (id: string) => Face; inChat?: boolean }>()
const { t } = useI18n()
const router = useRouter()
const SHAKE = 620
const LID = 420
const stage = ref<'shut' | 'shake' | 'lid' | 'open'>(canTake(props.deal, 'me') ? 'shut' : 'open')
const fresh = ref(false)
/** 送的人、收的人。你想要、請他買的，送的人是他。 */
const giver = computed(() => payerOf(props.deal))
const his = computed(() => giver.value !== 'me')
const other = computed(() => props.faceOf(his.value ? giver.value : props.deal.to))
const title = computed(() => t(his.value ? 'wallet.open.gift' : 'wallet.open.giftMine', { name: other.value.name }))
const sheet = computed(() => ({ ...sheetFor(props.deal.id), paper: 'plain' as const }))
const state = computed(() => {
  const { state: s, from } = props.deal
  return s === 'back' ? t('wallet.deal.back') : s ? formatDateTime(new Date(props.deal.endAt ?? props.deal.at)) : from === 'me' ? t('wallet.deal.giftMine') : ''
})
const rest = (ms: number): Promise<void> => new Promise((ok) => { setTimeout(ok, ms) })

async function tap(): Promise<void> {
  if (stage.value !== 'shut') return
  stage.value = 'shake'
  await rest(SHAKE)
  stage.value = 'lid'
  await Promise.all([answer(props.deal.id, true), rest(LID)])
  fresh.value = true
  stage.value = 'open'
}
async function refuse(): Promise<void> {
  open.value = false
  await answer(props.deal.id, false)
}
/** 帶著這份禮物回去找他說話。 */
async function talk(): Promise<void> {
  const chat = await loadRepo<{ shareTo(id: string, card: ShareCard): Promise<string> }>('chat')
  const to = await chat.shareTo(giver.value, giftCard(props.deal, props.faceOf('me').name, other.value.name))
  open.value = false
  await router.push(featureRoute('chat', 'room', { id: to, ask: '1' }))
}
</script>

<template>
  <SceneLayer v-model:open="open" :label="title">
    <div class="stage" :data-stage="stage" :data-fresh="fresh || undefined">
      <template v-if="stage !== 'open'">
        <p class="title">{{ title }}</p>
        <button type="button" class="tap" data-act="open-gift" :aria-label="t('wallet.open.giftTap')" @click="tap"><i class="halo" /><GiftBox :id="deal.id" :size="236" :open="stage === 'lid'" /></button>
        <p class="hint">{{ t('wallet.open.giftTap') }}</p>
        <GlassButton variant="ghost" class="refuse" :data-gone="stage !== 'shut' || undefined" data-act="refuse" @click="refuse">{{ t('wallet.open.back') }}</GlassButton>
      </template>
      <template v-else>
        <span class="show"><i class="rays" aria-hidden="true" /><GiftArt :art="deal.item!.art" :size="190" /></span>
        <h2>{{ deal.item!.name }}</h2>
        <p class="from">{{ deal.ask ? t('wallet.open.wantsFrom', { name: other.name }) : t(his ? 'wallet.home.from' : 'wallet.home.to', { name: other.name }) }}<template v-if="state"> · {{ state }}</template></p>
        <PaperSheet v-if="deal.note" class="card" :sheet="sheet" :pen="penOf(deal.from)"><p>{{ deal.note }}</p><small v-if="!deal.ask">{{ faceOf(deal.from).name }}</small></PaperSheet>
        <GlassButton v-if="his && deal.state === 'done' && !inChat && !fresh && isUsable('chat')" class="talk" data-act="talk" @click="talk">{{ t('wallet.open.talk', { name: other.name }) }}</GlassButton>
      </template>
    </div>
    <SparkBurst v-if="fresh" :n="24" />
  </SceneLayer>
</template>

<style scoped>
@layer features {
  .stage { width: min(100%, 340px); display: grid; justify-items: center; text-align: center; }
  .title { font-size: 18px; font-weight: 500; }
  .tap { position: relative; margin: 26px 0 18px; }
  .tap > svg { position: relative; }
  .halo { position: absolute; inset: 6% -8% -10%; border-radius: 50%; background: radial-gradient(closest-side, rgb(var(--box-glow-rgb) / 0.42), transparent); }
  .hint, .from { font-size: 13.500px; color: var(--scene-ink-soft); }
  .show { position: relative; display: grid; place-items: center; width: 220px; height: 206px; }
  .show > img { position: relative; }
  .rays { position: absolute; inset: -46px; border-radius: 50%; background: radial-gradient(closest-side, rgb(var(--box-glow-rgb) / 0.55), transparent 92%), repeating-conic-gradient(rgb(var(--box-glow-rgb) / 0.16) 0 9deg, transparent 9deg 24deg); mask: radial-gradient(closest-side, black 30%, transparent); }
  h2 { font-size: 23px; font-weight: 500; line-height: 1.4; overflow-wrap: anywhere; }
  .from { margin-top: 3px; }
  .card { width: min(100%, 292px); margin-top: 24px; padding: 26px 22px 20px; text-align: start; rotate: -1.200deg; }
  .card p { white-space: pre-line; }
  .card small { display: block; font-size: 0.86em; text-align: end; }
  .talk { margin-top: 22px; }
  .refuse { margin-top: 34px; background: rgb(var(--purse-shine-rgb) / 0.12); border-color: rgb(var(--purse-shine-rgb) / 0.4); color: var(--scene-ink); }
  .refuse[data-gone] { visibility: hidden; }
  @media (prefers-reduced-motion: no-preference) {
    [data-stage='shut'] .tap { animation: drop 520ms cubic-bezier(0.3, 1.5, 0.5, 1); }
    [data-stage='shut'] .halo { animation: glow 2.200s ease-in-out infinite; }
    [data-stage='shake'] .tap { animation: shake 620ms linear; transform-origin: 50% 90%; }
    .rays { animation: turn 26s linear infinite; }
    [data-fresh] .show > img { animation: out 640ms cubic-bezier(0.2, 1.5, 0.4, 1); }
    [data-fresh] :is(h2, .from) { animation: up 420ms 180ms ease-out backwards; }
    [data-fresh] .card { animation: up 520ms 420ms ease-out backwards; }
    @keyframes drop { from { translate: 0 -120px; opacity: 0; } }
    @keyframes glow { 50% { opacity: 0.55; scale: 1.08; } }
    @keyframes shake { 0%, 100% { rotate: 0deg; } 14%, 56% { rotate: -7deg; } 28%, 70% { rotate: 7deg; } 42%, 84% { rotate: -4deg; } }
    @keyframes turn { to { rotate: 360deg; } }
    @keyframes out { from { translate: 0 90px; scale: 0.3; opacity: 0; } }
    @keyframes up { from { translate: 0 22px; opacity: 0; } }
  }
}
</style>
