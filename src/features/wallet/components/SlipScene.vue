<script setup lang="ts">
// 打開一張轉帳單：誰轉給誰、多少、附言。按「收款」，印章蓋下來。請人代付的也是一張單子，中間換成那樣東西。
import { computed, ref } from 'vue'
import { formatDateTime, useI18n } from '@/core/i18n'
import { platform } from '@/core/platform'
import { GiftArt, GlassButton } from '@/ui'
import type { Face } from '../composables/useWallet'
import { canTake, yuan } from '../logic/deals'
import { answer } from '../logic/flow'
import { slipNo } from '../logic/slip'
import type { Deal } from '../types'
import SceneLayer from './SceneLayer.vue'
import SlipRoute from './SlipRoute.vue'
import SlipStamp from './SlipStamp.vue'
import SlipWaves from './SlipWaves.vue'
import SparkBurst from './SparkBurst.vue'

const open = defineModel<boolean>('open', { required: true })
const props = defineProps<{ deal: Deal; faceOf: (id: string) => Face }>()
const { t } = useI18n()
/** 印章落到紙上要多久（毫秒），和 SlipStamp 的動畫一樣。 */
const FALL = 280
const can = computed(() => canTake(props.deal, 'me'))
/** 剛按的：蓋章要有動畫。 */
const pressed = ref<'yes' | 'no'>()
/** 收款章落到紙上了。 */
const hit = ref(false)
const from = computed(() => props.faceOf(props.deal.from))
const to = computed(() => props.faceOf(props.deal.to))
const title = computed(() => (props.deal.ask ? t('wallet.open.wantsFrom', { name: to.value.name }) : props.deal.from === 'me' ? t('wallet.open.transferMine', { name: to.value.name }) : t('wallet.open.transfer', { name: from.value.name })))
const rows = computed(() => {
  const d = props.deal
  const at = (n: number): string => formatDateTime(new Date(n))
  return [
    { k: t('wallet.slip.no', { n: '' }).trim(), v: slipNo(d) }, { k: t('wallet.slip.at'), v: at(d.at) },
    ...(d.state && d.endAt ? [{ k: t(`wallet.slip.end.${d.state}`), v: at(d.endAt) }] : []),
  ]
})
const tail = computed(() => (props.deal.state === 'done' && props.deal.to === 'me' ? t('wallet.open.inWallet') : ''))
async function choose(yes: boolean): Promise<void> {
  if (pressed.value) return
  pressed.value = yes ? 'yes' : 'no'
  await answer(props.deal.id, yes)
  setTimeout(() => { platform.vibrate(20); hit.value = yes }, FALL)
}
</script>

<template>
  <SceneLayer v-model:open="open" :label="title">
    <div class="page"><div class="hold"><div class="slip" :data-pressed="(pressed && deal.state) || undefined">
                        <header><SlipWaves class="lace" /><b>{{ title }}</b></header>
                        <div class="main">
                          <SlipWaves class="waves" />
                          <div v-if="deal.item" class="item"><GiftArt :art="deal.item.art" :size="104" /><b>{{ deal.item.name }}</b></div>
                          <SlipRoute v-else :from="from" :to="to" :state="deal.state" />
                          <p class="money"><span>{{ yuan(deal.cents) }}</span><small>{{ t('wallet.unit') }}</small></p>
                          <p v-if="deal.note" class="note">{{ deal.note }}</p>
                        </div>
                        <div class="stub">
                          <dl><template v-for="r in rows" :key="r.k"><dt>{{ r.k }}</dt><dd>{{ r.v }}</dd></template></dl>
                          <SlipStamp class="mark" :deal="deal" :size="78" :fresh="!!pressed" />
                        </div>
                      </div><SparkBurst v-if="hit" class="spark" :n="22" /></div>
      <div class="end">
        <div v-if="can && !pressed" class="two">
          <GlassButton variant="ghost" size="lg" block class="refund" data-act="refund" @click="choose(false)">{{ t('wallet.open.refund') }}</GlassButton>
          <GlassButton size="lg" block class="collect" data-act="collect" @click="choose(true)">{{ t('wallet.open.collect') }}</GlassButton>
        </div>
        <p v-else-if="tail" class="tail">{{ tail }}</p>
      </div></div>
  </SceneLayer>
</template>

<style scoped>
@layer features {
  .page { width: 100%; display: grid; justify-items: center; }
  .hold { position: relative; width: min(100%, 326px); }
  .spark { top: auto; bottom: 56px; left: calc(100% - 61px); }
  .slip { --stub: 112px; border-radius: 22px; background: var(--slip-paper); color: var(--slip-text); filter: drop-shadow(0 26px 34px rgb(var(--slip-shade-rgb) / 0.5)); mask: radial-gradient(circle 11px at 0 calc(100% - var(--stub)), transparent 97%, black), radial-gradient(circle 11px at 100% calc(100% - var(--stub)), transparent 97%, black); mask-composite: intersect; overflow: hidden; }
  header { position: relative; isolation: isolate; height: 58px; display: grid; place-items: center; overflow: hidden; padding: 0 20px; background: linear-gradient(120deg, var(--slip-top), var(--slip-body)); color: var(--slip-ink); }
  header b { max-width: 100%; font-size: 15.500px; font-weight: 500; letter-spacing: 0.06em; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .lace { position: absolute; z-index: -1; right: -40px; top: -60px; width: 190px; height: 190px; opacity: 0.4; }
  .main { position: relative; isolation: isolate; display: grid; grid-template-columns: minmax(0, 1fr); padding: 24px 22px 20px; text-align: center; overflow: hidden; }
  .waves { position: absolute; z-index: -1; top: 50%; left: 50%; width: 330px; height: 330px; translate: -50% -38%; color: var(--slip-top); opacity: 0.25; }
  .item { display: grid; justify-items: center; gap: 4px; }
  .item b { font-size: 16px; font-weight: 500; }
  .money { margin-top: 16px; font-variant-numeric: tabular-nums; }
  .money span { font-size: 50px; font-weight: 500; line-height: 1.1; letter-spacing: -0.01em; }
  .money small { margin-inline-start: 6px; font-size: 15px; color: var(--slip-soft); }
  .note { justify-self: center; max-width: 100%; margin-top: 12px; padding: 0 14px 5px; border-bottom: 1px solid rgb(var(--slip-line-rgb) / 0.4); font: 400 19px/1.5 var(--hand-neat); overflow-wrap: anywhere; }
  .stub { position: relative; height: var(--stub); display: flex; align-items: center; justify-content: space-between; gap: 6px; margin: 0 12px; padding: 0 6px; border-top: 2px dashed rgb(var(--slip-line-rgb) / 0.35); }
  dl { min-width: 0; margin: 0; display: grid; gap: 1px; font-size: 11.500px; line-height: 1.45; }
  dt { color: var(--slip-soft); }
  dt:not(:first-child) { margin-top: 3px; }
  dd { margin: 0; font-variant-numeric: tabular-nums; white-space: nowrap; }
  dl:has(dt:nth-of-type(3)) { grid-template-columns: auto auto; column-gap: 6px; row-gap: 5px; }
  dl:has(dt:nth-of-type(3)) dt { margin: 0; }
  /* 收款後按鈕換成一行字，高度不變，單子才不會跳。 */
  .end { width: min(100%, 326px); min-height: 52px; margin-top: 24px; text-align: center; }
  .two { display: grid; grid-template-columns: 1fr 1.600fr; gap: 10px; }
  .refund { background: rgb(var(--purse-shine-rgb) / 0.12); border-color: rgb(var(--purse-shine-rgb) / 0.4); color: var(--scene-ink); }
  .collect { background: linear-gradient(160deg, var(--slip-top), var(--slip-body)); color: var(--slip-ink); }
  .tail { padding-top: 6px; font-size: 14px; color: var(--scene-ink-soft); }
  @media (max-height: 640px) {
    .main { padding-block: 16px 14px; }
    .money { margin-top: 8px; }
    .stub { height: 100px; }
    .slip { --stub: 100px; }
    .end { margin-top: 14px; }
  }
  @media (prefers-reduced-motion: no-preference) {
    .hold { animation: rise 420ms cubic-bezier(0.2, 1.2, 0.4, 1); }
    .slip[data-pressed] { animation: jolt 260ms 270ms ease-out; }
    .tail { animation: fade 400ms 500ms backwards; }
    @keyframes rise { from { translate: 0 70px; rotate: -3deg; opacity: 0; } }
    @keyframes jolt { 0% { translate: 0 0; } 25% { translate: 0 6px; rotate: 0.6deg; } 60% { translate: 0 -2px; rotate: -0.3deg; } 100% { translate: 0 0; } }
    @keyframes fade { from { opacity: 0; } }
  }
}
</style>
