<script setup lang="ts">
// 紅包：點「開」，金幣轉一圈，封口往上掀、下半往下收，露出金額和大家的手氣。已經領過、看自己發的，直接是拆開的樣子。
import { computed, ref } from 'vue'
import { formatDateTime, useI18n } from '@/core/i18n'
import { AvatarBlob, GlassButton } from '@/ui'
import type { Face } from '../composables/useWallet'
import { canTake, luckiest, partsOf, taken, yuan } from '../logic/deals'
import { answer } from '../logic/flow'
import { ALL, type Deal } from '../types'
import SceneLayer from './SceneLayer.vue'
import SparkBurst from './SparkBurst.vue'

const open = defineModel<boolean>('open', { required: true })
const props = defineProps<{ deal: Deal; now: number; faceOf: (id: string) => Face; inChat?: boolean }>()
const { t } = useI18n()
const SPIN = 760
const stage = ref<'shut' | 'spin' | 'open'>(canTake(props.deal, 'me') ? 'shut' : 'open')
/** 單獨給你的才能退回；拆開以後按鈕只是看不見，紅包才不會跳位置。 */
const asked = stage.value === 'shut' && props.deal.to !== ALL
/** 剛剛才拆的：有光點。 */
const fresh = ref(false)
const from = computed(() => props.faceOf(props.deal.from))
const group = computed(() => props.deal.to === ALL)
const rows = computed(() => taken(props.deal, props.now))
const mine = computed(() => rows.value.find((x) => x.who === 'me'))
const best = computed(() => luckiest(props.deal, props.now))
const note = computed(() => props.deal.note || t('wallet.send.luckyNote'))
/** 自己發給一個人的，寫總共多少。 */
const amount = computed(() => mine.value?.cents ?? (group.value ? undefined : props.deal.cents))
const line = computed(() => {
  if (mine.value) return t('wallet.open.inWallet')
  if (group.value) return props.deal.from === 'me' ? '' : t('wallet.open.missed')
  if (props.deal.state === 'back' || props.deal.state === 'late') return t(`wallet.deal.${props.deal.state}`)
  return t(`wallet.deal.${props.deal.state ? 'mineDone' : 'mineOpen'}`)
})

async function tap(): Promise<void> {
  if (stage.value !== 'shut') return
  stage.value = 'spin'
  const wait = new Promise((ok) => { setTimeout(ok, SPIN) })
  await Promise.all([answer(props.deal.id, true), wait])
  fresh.value = true
  stage.value = 'open'
}
async function refuse(): Promise<void> {
  open.value = false
  await answer(props.deal.id, false)
}
</script>

<template>
  <SceneLayer v-model:open="open" :label="t('wallet.open.red', { name: from.name })">
    <div class="page">
      <div class="packet" :data-stage="stage" :data-fresh="fresh || undefined">
        <div class="inside">
          <div class="top"><AvatarBlob :seed="from.seed" :asset-id="from.avatarId" :size="54" shape="round" /></div>
          <b>{{ t('wallet.open.red', { name: from.name }) }}</b>
          <p class="note">{{ note }}</p>
          <p v-if="amount !== undefined" class="money"><span>{{ yuan(amount) }}</span><small>{{ t('wallet.unit') }}</small></p>
          <p v-if="line" class="line">{{ line }}</p>
          <template v-if="group">
            <p class="count">{{ t('wallet.open.got', { parts: partsOf(deal), n: rows.length }) }}</p>
            <ul class="takers">
              <li v-for="x in rows" :key="x.who">
                <AvatarBlob :seed="faceOf(x.who).seed" :asset-id="faceOf(x.who).avatarId" :size="36" shape="round" />
                <span><b>{{ faceOf(x.who).name }}</b><small>{{ formatDateTime(new Date(x.at)) }}</small></span>
                <span class="got"><b>{{ t('wallet.money', { n: yuan(x.cents) }) }}</b><small v-if="x.who === best" class="best">{{ t('wallet.open.best') }}</small></span>
              </li>
            </ul>
          </template>
        </div>
        <div class="lower" aria-hidden="true" />
        <div class="flap">
          <AvatarBlob :seed="from.seed" :asset-id="from.avatarId" :size="58" shape="round" />
          <span>{{ t('wallet.open.red', { name: from.name }) }}</span>
          <p>{{ note }}</p>
        </div>
        <button v-if="stage !== 'open'" type="button" class="coin" data-act="open-red" @click="tap"><span>{{ t('wallet.open.tap') }}</span></button>
      </div>
      <GlassButton v-if="asked" variant="ghost" class="refuse" :data-gone="stage !== 'shut' || undefined" data-act="refuse" @click="refuse">{{ t('wallet.open.back') }}</GlassButton>
    </div>
    <SparkBurst v-if="fresh" />
  </SceneLayer>
</template>

<style scoped>
@layer features {
  .page { width: 100%; display: grid; justify-items: center; }
  .packet { position: relative; width: min(100%, 304px); height: 446px; border-radius: 24px; overflow: hidden; background: var(--packet-paper); color: var(--packet-paper-ink); box-shadow: 0 30px 60px -20px rgb(var(--packet-shade-rgb) / 0.8); }
  .inside { height: 100%; display: flex; flex-direction: column; align-items: center; overflow-y: auto; padding-bottom: 20px; text-align: center; }
  .top { width: 100%; height: 104px; flex: none; display: grid; align-items: end; justify-items: center; background: radial-gradient(ellipse 78% 82px at 50% 0, var(--packet-body) 98%, transparent); }
  .top > * { border: 3px solid var(--packet-paper); }
  .inside > b { margin-top: 10px; font-size: 15px; font-weight: 500; }
  .note { padding: 4px 26px 0; font-size: 13.500px; line-height: 1.5; color: var(--packet-paper-soft); overflow-wrap: anywhere; }
  .money { margin-top: 22px; color: var(--packet-money); font-variant-numeric: tabular-nums; }
  .money span { font-size: 50px; font-weight: 500; line-height: 1.1; }
  .money small { margin-inline-start: 5px; font-size: 15px; }
  .line { margin-top: 4px; font-size: 13px; color: var(--packet-paper-soft); }
  .count { align-self: stretch; margin: 20px 18px 0; padding-bottom: 7px; border-bottom: 1px solid rgb(var(--packet-shade-rgb) / 0.12); font-size: 12px; text-align: start; color: var(--packet-paper-soft); }
  .takers { align-self: stretch; margin: 0; padding: 4px 18px 0; list-style: none; }
  .takers li { display: flex; align-items: center; gap: 10px; padding: 9px 0; text-align: start; }
  .takers li > span { min-width: 0; display: grid; gap: 1px; }
  .takers li > span:nth-child(2) { flex: 1; }
  .takers b { font-size: 14px; font-weight: 500; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .takers small { font-size: 11.500px; color: var(--packet-paper-soft); }
  .got { justify-items: end; font-variant-numeric: tabular-nums; }
  .takers .best { color: var(--packet-gold-ink); font-weight: 500; }

  .flap, .lower { position: absolute; inset-inline: 0; transition: translate 560ms cubic-bezier(0.6, 0, 0.3, 1); }
  .lower { bottom: 0; height: 46%; background: radial-gradient(circle at 12% 90%, rgb(var(--packet-foil-rgb) / 0.13) 0 34px, transparent 35px), radial-gradient(circle at 88% 82%, rgb(var(--packet-foil-rgb) / 0.13) 0 46px, transparent 47px), linear-gradient(var(--packet-deep), var(--packet-body)); }
  .flap { top: 0; left: -18%; right: -18%; height: 72%; display: flex; flex-direction: column; align-items: center; padding: 56px 24% 0; border-radius: 0 0 50% 50% / 0 0 24% 24%; background: linear-gradient(var(--packet-top), var(--packet-body)); color: var(--packet-ink); box-shadow: 0 6px 16px rgb(var(--packet-shade-rgb) / 0.4), inset 0 -2px 0 rgb(var(--packet-foil-rgb) / 0.5); text-align: center; }
  .flap span:not(:first-child) { margin-top: 12px; font-size: 14.500px; color: var(--packet-ink-soft); }
  .flap p { margin-top: 12px; font: 500 23px/1.45 var(--hand-neat); color: var(--packet-gold); overflow-wrap: anywhere; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 3; overflow: hidden; }
  .coin { position: absolute; top: 72%; left: 50%; width: 94px; height: 94px; margin: -52px 0 0 -47px; display: grid; place-items: center; border-radius: 50%; color: var(--packet-gold-ink); background: radial-gradient(circle at 34% 26%, var(--packet-paper), var(--packet-gold) 42%, var(--packet-gold-deep)); box-shadow: 0 8px 18px rgb(var(--packet-shade-rgb) / 0.5), inset 0 0 0 4px rgb(var(--packet-foil-rgb) / 0.55), inset 0 0 0 5px rgb(var(--packet-shade-rgb) / 0.16); }
  .coin span { font: 600 40px/1 var(--hand-neat); }
  .coin::after { content: ''; position: absolute; inset: 0; border-radius: 50%; border: 2px solid var(--packet-gold); opacity: 0; }
  .coin:active { scale: 0.95; }
  [data-stage='open'] .flap { translate: 0 -108%; }
  [data-stage='open'] .lower { translate: 0 108%; }
  .refuse { margin-top: 22px; background: rgb(var(--purse-shine-rgb) / 0.12); border-color: rgb(var(--purse-shine-rgb) / 0.4); color: var(--scene-ink); }
  .refuse[data-gone] { visibility: hidden; }
  @media (max-height: 640px) { .packet { height: 396px; } }
  @media (prefers-reduced-motion: no-preference) {
    [data-stage='shut'] { animation: rise 420ms cubic-bezier(0.2, 1.3, 0.4, 1); }
    [data-stage='shut'] .coin::after { animation: beat 1.900s ease-out infinite; }
    [data-stage='spin'] .coin { animation: spin 380ms linear infinite; }
    [data-fresh] .money { animation: pop 520ms 260ms cubic-bezier(0.2, 1.5, 0.4, 1) backwards; }
    @keyframes rise { from { translate: 0 60px; scale: 0.86; opacity: 0; } }
    @keyframes beat { from { scale: 1; opacity: 0.9; } to { scale: 1.42; opacity: 0; } }
    @keyframes spin { to { transform: rotateY(360deg); } }
    @keyframes pop { from { scale: 0.4; opacity: 0; } }
  }
}
</style>
