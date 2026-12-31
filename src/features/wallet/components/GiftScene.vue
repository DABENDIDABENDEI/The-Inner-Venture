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
import PageTop from './art/PageTop.vue'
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
        <PageTop class="ears" :wrap="wrap" />
        <WrapPatch class="card" :wrap="wrap" tint="gift" ground="page" :gap="8">
          <span class="show"><i class="rays" aria-hidden="true" /><GiftArt :art="deal.item!.art" :size="172" /></span>
          <h2>{{ deal.item!.name }}</h2>
          <p class="from">{{ title }}<br>{{ at }}</p>
          <StateTag :state="stateOf(deal)" class="tag" />
          <PaperSheet v-if="deal.note" class="paper" :sheet="sheet" :pen="penOf(deal.from)"><p>{{ deal.note }}</p><small v-if="!deal.ask">{{ faceOf(deal.from).name }}</small></PaperSheet>
        </WrapPatch>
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
  .tap { position: relative; margin: 34px 0 18px; }
  .box { position: relative; width: 240px; height: 240px; }
  .halo { position: absolute; inset: -4% -12% -10%; border-radius: 50%; background: radial-gradient(closest-side, rgb(var(--purse-shine-rgb) / 0.36), transparent); }
  .hint { font: 700 16px/1.4 var(--font-round); }
  .refuse { margin-top: 18px; background: var(--scene-fill); border-color: var(--scene-line); color: var(--scene-ink); }
  .refuse[data-gone] { visibility: hidden; }
  .out { position: relative; isolation: isolate; width: min(100%, 304px); padding-top: 50px; }
  .ears { position: absolute; z-index: -1; top: 0; inset-inline: 14px; width: auto; }
  .card { --r: 46px; display: grid; grid-template-columns: minmax(0, 1fr); justify-items: center; padding: 22px 22px 28px; font-family: var(--font-round); font-weight: 700; }
  .show { position: relative; width: 190px; height: 178px; display: grid; place-items: center; }
  .show > img { position: relative; }
  .rays { position: absolute; inset: -14px; border-radius: 50%; background: repeating-conic-gradient(color-mix(in srgb, var(--w-mark) 42%, transparent) 0 9deg, transparent 9deg 24deg); mask: radial-gradient(closest-side, #000 30%, transparent); }
  h2 { max-width: 100%; margin-top: 4px; font-size: 24px; font-weight: 700; line-height: 1.35; overflow-wrap: anywhere; }
  .from { margin-top: 3px; font-size: 13.500px; line-height: 1.5; color: var(--w-soft); overflow-wrap: anywhere; }
  .tag { margin-top: 9px; }
  .paper { width: 100%; margin-top: 24px; padding: 26px 18px 18px; text-align: start; rotate: -1.200deg; font-weight: 400; }
  .paper p { white-space: pre-line; overflow-wrap: anywhere; }
  .paper small { display: block; font-size: 0.86em; text-align: end; }
  .talk { margin-top: 26px; }
  .out[data-wrap='stamp'] .card, .out[data-wrap='comic'] .card { --r: 6px; }
  .out[data-wrap='star'] .card { --r: 34px; padding-top: 30px; }
  @media (max-height: 640px) { .tap { margin-block: 26px 10px; } .box { width: 190px; height: 190px; } }
  @media (prefers-reduced-motion: no-preference) {
    [data-stage='shut'] .tap { animation: drop 520ms cubic-bezier(0.3, 1.5, 0.5, 1); }
    [data-stage='shut'] .box { animation: nudge 2.800s 700ms ease-in-out infinite; transform-origin: 50% 90%; }
    .rays { animation: turn 26s linear infinite; }
    [data-fresh] .out { animation: up 460ms cubic-bezier(0.2, 1.1, 0.4, 1); }
    [data-fresh] .show > img { animation: out 680ms 80ms cubic-bezier(0.2, 1.5, 0.4, 1) backwards; }
    [data-fresh] .paper { animation: up 520ms 460ms ease-out backwards; }
    @keyframes drop { from { translate: 0 -120px; opacity: 0; } }
    @keyframes nudge { 0%, 70%, 100% { rotate: 0deg; } 76%, 88% { rotate: -5deg; } 82%, 94% { rotate: 5deg; } }
    @keyframes turn { to { rotate: 360deg; } }
    @keyframes out { from { translate: 0 90px; scale: 0.3; opacity: 0; } }
    @keyframes up { from { translate: 0 30px; opacity: 0; } }
  }
}
</style>
