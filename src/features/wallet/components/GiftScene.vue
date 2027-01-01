<script setup lang="ts">
// 拆禮物：點盒子，蝴蝶結鬆開、蓋子飛起來、東西跳出來，下面是他手寫的小卡。拆過的、你送他的，直接看到東西和卡片。
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { featureRoute, isUsable, loadRepo, type ShareCard } from '@/core/feature'
import { formatDateTime, useI18n } from '@/core/i18n'
import { penOf, sheetFor } from '@/core/paper'
import { GiftArt, GlassButton, PaperSheet } from '@/ui'
import type { Face } from '../composables/useWallet'
import { canTake, payerOf } from '../logic/deals'
import { answer } from '../logic/flow'
import { stateOf } from '../logic/state'
import { giftCard, titleOf } from '../logic/words'
import { wrapOf } from '../logic/wraps'
import type { Deal } from '../types'
import GiftBox from './art/GiftBox.vue'
import SceneLayer from './SceneLayer.vue'
import SparkBurst from './SparkBurst.vue'
import StateTag from './StateTag.vue'
import WrapPatch from './WrapPatch.vue'

const open = defineModel<boolean>('open', { required: true })
const props = defineProps<{ deal: Deal; faceOf: (id: string) => Face; now?: number; inChat?: boolean }>()
const { t } = useI18n()
const router = useRouter()
/** 蝴蝶結鬆開、蓋子飛走各要多久（毫秒）。 */
const BOW = 480
const LID = 440
const stage = ref<'shut' | 'bow' | 'lid' | 'open'>(canTake(props.deal, 'me') ? 'shut' : 'open')
const fresh = ref(false)
const wrap = computed(() => wrapOf(props.deal))
/** 送的人、收的人。你想要、請他買的，送的人是他。 */
const giver = computed(() => payerOf(props.deal))
const his = computed(() => giver.value !== 'me')
const other = computed(() => props.faceOf(his.value ? giver.value : props.deal.to))
const title = computed(() => titleOf(props.deal, (id) => props.faceOf(id).name))
const sheet = computed(() => ({ ...sheetFor(props.deal.id), paper: 'plain' as const }))
const at = computed(() => formatDateTime(new Date(props.deal.endAt ?? props.deal.at)))
const rest = (ms: number): Promise<void> => new Promise((ok) => { setTimeout(ok, ms) })

async function tap(): Promise<void> {
  if (stage.value !== 'shut') return
  stage.value = 'bow'
  await rest(BOW)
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
        <WrapPatch class="title" :wrap="wrap" tint="gift" :gap="5">{{ title }}</WrapPatch>
        <button type="button" class="tap" data-act="open-gift" :aria-label="t('wallet.state.gift.open')" @click="tap"><i class="halo" /><GiftBox class="box" :wrap="wrap" :step="stage === 'shut' ? undefined : stage" /></button>
        <p class="hint">{{ t('wallet.state.gift.open') }}</p>
        <GlassButton variant="ghost" class="refuse" :data-gone="stage !== 'shut' || undefined" data-act="refuse" @click="refuse">{{ t('wallet.open.back') }}</GlassButton>
      </template>
      <div v-else class="out" :data-wrap="wrap" data-tint="gift">
        <span class="show"><i class="rays" aria-hidden="true" /><i class="halo" /><GiftArt :art="deal.item!.art" class="thing" /><i class="floor" aria-hidden="true" /></span>
        <WrapPatch class="plate" :wrap="wrap" tint="gift" :gap="5">
          <h2>{{ deal.item!.name }}</h2>
          <p class="from">{{ title }}<span>{{ at }}</span></p>
          <StateTag :state="stateOf(deal)" class="tag" />
        </WrapPatch>
        <PaperSheet v-if="deal.note" class="paper" :sheet="sheet" :pen="penOf(deal.from)"><p>{{ deal.note }}</p><small v-if="!deal.ask">{{ faceOf(deal.from).name }}</small></PaperSheet>
        <GlassButton v-if="his && deal.state === 'done' && !inChat && !fresh && isUsable('chat')" class="talk" data-act="talk" @click="talk">{{ t('wallet.open.talk', { name: other.name }) }}</GlassButton>
      </div>
    </div>
    <SparkBurst v-if="fresh" :n="24" />
  </SceneLayer>
</template>

<style scoped>
@layer features {
  .stage { width: 100%; display: grid; justify-items: center; text-align: center; }
  .title { max-width: 100%; padding: 13px 24px; font: 700 19px/1.35 var(--font-round); overflow-wrap: anywhere; }
  .tap { position: relative; margin: clamp(22px, 5cqh, 38px) 0 clamp(8px, 3cqh, 18px); }
  .box { position: relative; width: clamp(150px, 38cqh, 250px); aspect-ratio: 1; }
  .halo { position: absolute; inset: -4% -12% -10%; border-radius: 50%; background: radial-gradient(closest-side, rgb(var(--purse-shine-rgb) / 0.36), transparent); }
  .hint { font: 700 16px/1.4 var(--font-round); }
  .refuse { margin-top: 18px; background: var(--scene-fill); border-color: var(--scene-line); color: var(--scene-ink); }
  .refuse[data-gone] { visibility: hidden; }
  /* 拆開以後：東西在燈光裡，下面是名牌，手寫卡壓在名牌下緣。大小跟著畫面高度，小螢幕不用捲動也看得完。 */
  .out { --art: clamp(112px, 31cqh, 230px); width: min(100%, 320px); display: grid; grid-template-columns: minmax(0, 1fr); justify-items: center; }
  .show { position: relative; width: var(--art); height: var(--art); margin-bottom: clamp(12px, 3cqh, 24px); }
  .thing { position: relative; z-index: 1; width: 100%; height: 100%; filter: drop-shadow(0 10px 14px rgb(var(--shadow-rgb) / 0.3)); }
  .rays { position: absolute; inset: -42%; border-radius: 50%; background: repeating-conic-gradient(rgb(var(--purse-shine-rgb) / 0.2) 0 8deg, transparent 8deg 24deg); mask: radial-gradient(closest-side, #000 24%, transparent); }
  .floor { position: absolute; inset: auto 8% -5%; height: 12%; border-radius: 50%; background: radial-gradient(closest-side, rgb(var(--shadow-rgb) / 0.5), transparent); }
  .plate { max-width: 100%; min-width: 216px; display: grid; justify-items: center; padding: 15px 26px 17px; font-family: var(--font-round); font-weight: 700; }
  h2 { max-width: 100%; font-size: clamp(20px, 4cqh, 25px); font-weight: 700; line-height: 1.3; overflow-wrap: anywhere; }
  .from { max-width: 100%; display: flex; flex-wrap: wrap; justify-content: center; gap: 0 8px; margin-top: 2px; font-size: 13px; line-height: 1.5; color: var(--w-soft); overflow-wrap: anywhere; }
  .tag { margin-top: 8px; }
  .paper { --line: 30px; width: calc(100% - 12px); margin-top: 18px; padding: 24px 20px 12px; font-size: 17px; text-align: start; rotate: -1.200deg; font-weight: 400; }
  .paper p { white-space: pre-line; overflow-wrap: anywhere; }
  .paper small { display: block; font-size: 0.86em; text-align: end; }
  .talk { margin-top: 22px; }
  @media (prefers-reduced-motion: no-preference) {
    [data-stage='shut'] .tap { animation: drop 520ms cubic-bezier(0.3, 1.5, 0.5, 1); }
    [data-stage='shut'] .box { animation: nudge 2.800s 700ms ease-in-out infinite; transform-origin: 50% 90%; }
    .rays { animation: turn 26s linear infinite; }
    .thing { animation: float 4.500s ease-in-out infinite; }
    [data-fresh] .show { animation: out 680ms cubic-bezier(0.2, 1.5, 0.4, 1); }
    [data-fresh] .plate { animation: up 460ms 320ms cubic-bezier(0.2, 1.1, 0.4, 1) backwards; }
    [data-fresh] .paper { animation: up 520ms 620ms ease-out backwards; }
    @keyframes drop { from { translate: 0 -120px; opacity: 0; } }
    @keyframes nudge { 0%, 70%, 100% { rotate: 0deg; } 76%, 88% { rotate: -5deg; } 82%, 94% { rotate: 5deg; } }
    @keyframes float { 50% { translate: 0 -2.500%; } }
    @keyframes turn { to { rotate: 360deg; } }
    @keyframes out { from { translate: 0 90px; scale: 0.3; opacity: 0; } }
    @keyframes up { from { translate: 0 30px; opacity: 0; } }
  }
}
</style>
