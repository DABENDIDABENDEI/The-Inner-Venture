<script setup lang="ts">
// 打開一張轉帳單。按「收款」，錢包的扣子打開、硬幣掉進去、再扣回去。請人代付的也是一張單子，中間換成那樣東西。
import { computed, ref } from 'vue'
import { formatDateTime, useI18n } from '@/core/i18n'
import { platform } from '@/core/platform'
import { GiftArt } from '@/ui'
import type { Face } from '../composables/useWallet'
import { canTake, yuan } from '../logic/deals'
import { answer } from '../logic/flow'
import { slipNo } from '../logic/slip'
import { stateOf } from '../logic/state'
import { titleOf } from '../logic/words'
import { wrapOf } from '../logic/wraps'
import type { Deal } from '../types'
import TickMarks from './art/TickMarks.vue'
import PurseFrame from './PurseFrame.vue'
import SceneLayer from './SceneLayer.vue'
import SlipRoute from './SlipRoute.vue'
import SparkBurst from './SparkBurst.vue'
import StateTag from './StateTag.vue'
import StitchButton from './StitchButton.vue'

const open = defineModel<boolean>('open', { required: true })
const props = defineProps<{ deal: Deal; faceOf: (id: string) => Face; now?: number; inChat?: boolean }>()
const { t } = useI18n()
/** 扣子打開、硬幣落下要多久（毫秒）。 */
const DROP = 640
const can = computed(() => canTake(props.deal, 'me'))
/** put：扣子開著；shut：剛扣回去。 */
const step = ref<'put' | 'shut'>()
const busy = ref(false)
const before = stateOf(props.deal)
const state = computed(() => (step.value === 'put' ? before : stateOf(props.deal)))
const label = computed(() => titleOf(props.deal, (id) => props.faceOf(id).name))
const rows = computed(() => {
  const d = props.deal
  const at = (n: number): string => formatDateTime(new Date(n))
  const done = step.value === 'put' ? undefined : d.state
  return [{ k: t('wallet.slip.no'), v: slipNo(d) }, { k: t(d.ask ? 'wallet.slip.sent' : 'wallet.slip.at'), v: at(d.at) }, { k: t(`wallet.slip.${d.ask ? 'paid' : 'end'}.${done ?? 'open'}`), v: done && d.endAt ? at(d.endAt) : '—' }]
})
const tail = computed(() => (props.deal.state === 'done' && props.deal.to === 'me' && step.value !== 'put' ? t('wallet.open.inWallet') : ''))
async function choose(yes: boolean): Promise<void> {
  if (busy.value) return
  busy.value = true
  if (!yes) { await answer(props.deal.id, false); return }
  step.value = 'put'
  await Promise.all([answer(props.deal.id, true), new Promise((ok) => { setTimeout(ok, DROP) })])
  step.value = 'shut'
  platform.vibrate(20)
}
</script>

<template>
  <SceneLayer v-model:open="open" :label="label">
    <div class="hold" data-part="slip">
      <PurseFrame :wrap="wrapOf(deal)" :tint="deal.kind" :open="step === 'put'" class="purse" :data-step="step">
        <h2><TickMarks /><span>{{ t(deal.ask ? 'wallet.slip.ask' : 'wallet.slip.title') }}</span><TickMarks side="right" /></h2>
        <StateTag :key="state.key" :state="state" big class="tag" :data-fresh="step === 'shut' || undefined" />
        <div v-if="deal.item" class="item"><GiftArt :art="deal.item.art" :size="96" /><b>{{ deal.item.name }}</b></div>
        <SlipRoute v-else class="who" :from="faceOf(deal.from)" :to="faceOf(deal.to)" />
        <p class="money" :data-long="deal.cents > 999_999 || undefined"><span>{{ yuan(deal.cents) }}</span><small>{{ t('wallet.unit') }}</small></p>
        <p v-if="deal.note" class="note"><TickMarks two /><span>{{ deal.note }}</span><TickMarks two side="right" /></p>
        <dl><template v-for="r in rows" :key="r.k"><dt>{{ r.k }}</dt><dd>{{ r.v }}</dd></template></dl>
        <div v-if="can && !step" class="two">
          <StitchButton data-act="refund" @click="choose(false)">{{ t('wallet.open.refund') }}</StitchButton>
          <StitchButton fill data-act="collect" @click="choose(true)">{{ t('wallet.open.collect') }}</StitchButton>
        </div>
        <p v-else-if="tail || step" class="tail">{{ tail }}</p>
      </PurseFrame>
      <SparkBurst v-if="step === 'shut'" class="spark" :n="22" />
    </div>
  </SceneLayer>
</template>

<style scoped>
@layer features {
  .hold { position: relative; width: min(100%, 330px); font-family: var(--font-round); font-weight: 700; }
  .spark { top: 34px; }
  .purse { text-align: center; }
  h2 { display: flex; align-items: center; justify-content: center; gap: 12px; font-size: 25px; font-weight: 700; line-height: 1.3; letter-spacing: 0.06em; }
  .tag { margin-top: 5px; }
  .who { margin-top: 13px; }
  .item { display: grid; justify-items: center; gap: 2px; margin-top: 8px; }
  .item b { font-size: 17px; overflow-wrap: anywhere; }
  .money { margin-top: 8px; color: var(--tint-act); font-variant-numeric: tabular-nums; white-space: nowrap; }
  .money span { font-size: 50px; line-height: 1.15; }
  .money[data-long] span { font-size: 42px; }
  .money small { margin-inline-start: 6px; font-size: 24px; color: var(--w-text); }
  .note { display: flex; align-items: center; justify-content: center; gap: 9px; margin-top: 3px; font-size: 16px; line-height: 1.45; }
  .note span { min-width: 0; overflow-wrap: anywhere; }
  .note svg { width: 19px; height: 19px; }
  dl { margin: 13px 0 0; padding-top: 11px; border-top: 2px dashed var(--tint); display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 5px 14px; font-size: 13px; line-height: 1.4; text-align: start; }
  dd { margin: 0; text-align: end; font-variant-numeric: tabular-nums; }
  dt { color: var(--w-soft); }
  /* 收款後按鈕換成一行字，高度不變，錢包才不會跳。 */
  .two { display: grid; grid-template-columns: 1fr 1.150fr; gap: 10px; margin: 15px -4px 0; }
  .tail { min-height: 50px; display: grid; place-items: center; margin-top: 15px; font-size: 15px; }
  @media (max-height: 640px) { .money span { font-size: 40px; } dl { margin-top: 8px; padding-top: 8px; } .two, .tail { margin-top: 10px; } }
  @media (prefers-reduced-motion: no-preference) {
    .purse { animation: rise 440ms cubic-bezier(0.2, 1.2, 0.4, 1); }
    .purse[data-step='shut'] { animation: snap 320ms ease-out; }
    .tag[data-fresh] { animation: pop 420ms cubic-bezier(0.2, 1.8, 0.4, 1); }
    @keyframes rise { from { translate: 0 70px; rotate: -3deg; opacity: 0; } }
    @keyframes snap { 0% { scale: 1; } 30% { scale: 1.030 0.970; } 65% { scale: 0.990 1.010; } }
    @keyframes pop { from { scale: 0.4; opacity: 0; } }
  }
}
</style>
