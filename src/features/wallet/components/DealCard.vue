<script setup lang="ts">
// 聊天裡的一張布章：左邊是包裝好的東西，右邊寫誰給的、多少、現在怎麼樣。點了打開。
import { computed, ref } from 'vue'
import type { ChatLinkContext, ShareCard } from '@/core/feature'
import { useI18n } from '@/core/i18n'
import { GiftArt } from '@/ui'
import { useDeal } from '../composables/useWallet'
import { yuan } from '../logic/deals'
import { seenCents, stateOf, type State } from '../logic/state'
import { titleOf } from '../logic/words'
import { wrapOf } from '../logic/wraps'
import type { DealKind } from '../types'
import TickMarks from './art/TickMarks.vue'
import WrapArt from './art/WrapArt.vue'
import DealOpener from './DealOpener.vue'
import StateTag from './StateTag.vue'
import WrapPatch from './WrapPatch.vue'

const props = defineProps<{ card: ShareCard; mine: boolean; context?: ChatLinkContext }>()
const { t } = useI18n()
const id = computed(() => props.card.view!.ref)
const { deal, now, nameOf } = useDeal(() => id.value)
const open = ref(false)
const kind = computed<DealKind>(() => deal.value?.kind ?? (props.card.icon === 'gift' ? 'gift' : props.card.icon === 'swap' ? 'transfer' : 'red'))
const state = computed<State>(() => (deal.value ? stateOf(deal.value, now.value) : { tone: 'off', key: `${kind.value}.late` }))
const title = computed(() => (deal.value ? titleOf(deal.value, nameOf) : props.card.title))
const cents = computed(() => (deal.value ? seenCents(deal.value, now.value) : undefined))
/** 看得到是什麼的禮物：拆過的、你送的、你想要的。 */
const item = computed(() => (state.value.key === 'gift.open' ? undefined : deal.value?.item))
/** 你發的紅包，在卡片上只寫祝福語。 */
const amount = computed(() => (kind.value === 'red' && !state.value.key.endsWith('done') ? undefined : cents.value))
const words = computed(() => {
  if (item.value) return item.value.name
  if (kind.value === 'gift') return ''
  return (deal.value?.note ?? props.card.note) || (kind.value === 'red' ? t('wallet.send.luckyNote') : '')
})
</script>

<template>
  <button type="button" class="deal" data-part="deal" :data-kind="deal?.ask ? 'ask' : kind" :data-state="deal?.state ?? 'open'" :data-tone="state.tone" @click.stop="open = true">
    <WrapPatch as="span" class="card" :wrap="wrapOf(deal)" :tint="kind" :tab="mine ? 'right' : 'left'">
      <span class="pic">
        <TickMarks v-if="state.tone === 'act' || state.tone === 'wait'" class="ticks" up />
        <GiftArt v-if="item" :art="item.art" :size="74" /><WrapArt v-else :kind="kind" :wrap="wrapOf(deal)" :size="82" :open="kind === 'red' && state.tone === 'ok'" class="art" />
      </span>
      <span class="text">
        <b>{{ title }}</b>
        <span v-if="amount !== undefined" class="money" :data-long="amount > 999_999 || undefined">{{ yuan(amount) }}<small>{{ t('wallet.unit') }}</small></span>
        <span v-if="words" class="words">{{ words }}</span>
        <StateTag :state="state" />
      </span>
    </WrapPatch>
  </button>
  <DealOpener v-if="open" :id="id" v-model:open="open" in-chat />
</template>

<style scoped>
@layer features {
  .deal { container-type: inline-size; width: 268px; max-width: 100%; display: block; padding: 5px 10px 9px; background: none; text-align: start; }
  .deal:active { scale: 0.985; }
  .card { min-height: 116px; display: grid; grid-template-columns: 84px minmax(0, 1fr); align-items: center; padding: 14px 13px 14px 11px; font-family: var(--font-round); font-weight: 700; }
  .pic { position: relative; display: grid; place-items: center; padding-top: 6px; }
  .ticks { position: absolute; z-index: 1; left: -1px; top: -9px; width: 26px; height: 22px; rotate: -14deg; }
  .text { min-width: 0; align-self: stretch; display: flex; flex-direction: column; align-items: flex-start; justify-content: center; gap: 5px; margin-inline-start: 7px; padding-inline-start: 10px; border-inline-start: 1.500px solid color-mix(in srgb, var(--w-soft) 34%, transparent); }
  b, .words { max-width: 100%; overflow-wrap: anywhere; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden; }
  b { font-size: 15.500px; line-height: 1.32; }
  .words { font-size: 13.500px; line-height: 1.4; color: var(--w-soft); }
  .money { font-size: 23px; line-height: 1.1; white-space: nowrap; font-variant-numeric: tabular-nums; }
  .money[data-long] { font-size: 19px; }
  .money small { margin-inline-start: 3px; font-size: 14px; }
  @container (max-width: 246px) {
    .card { grid-template-columns: 66px minmax(0, 1fr); padding-inline: 9px 10px; }
    .art { max-width: 66px; }
    b { font-size: 14.500px; }
    .money { font-size: 19px; }
  }
  @media (prefers-reduced-motion: no-preference) {
    .deal[data-tone='act'] .art { animation: nudge 3.600s ease-in-out infinite; transform-origin: 50% 90%; }
    @keyframes nudge { 0%, 76%, 100% { rotate: 0deg; } 81% { rotate: -6deg; } 87% { rotate: 6deg; } 93% { rotate: -3deg; } }
  }
}
</style>
