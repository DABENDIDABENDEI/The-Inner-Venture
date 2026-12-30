<script setup lang="ts">
// 聊天裡的轉帳單：左邊是金額和附言，右邊是可以撕下來的一聯，寫著收了沒有。
import { computed } from 'vue'
import { useI18n } from '@/core/i18n'
import { canTake, yuan } from '../logic/deals'
import { slipNo } from '../logic/slip'
import type { Deal } from '../types'
import SlipStamp from './SlipStamp.vue'
import SlipWaves from './SlipWaves.vue'

const props = defineProps<{ deal: Deal; title: string }>()
const { t } = useI18n()
const can = computed(() => canTake(props.deal, 'me'))
</script>

<template>
  <span class="slip" :data-can="can || undefined">
    <span class="main">
      <SlipWaves class="waves" />
      <span class="top"><span>{{ title }}</span></span>
      <span class="money"><b>{{ yuan(deal.cents) }}</b><small>{{ t('wallet.unit') }}</small></span>
      <span v-if="deal.note" class="note">{{ deal.note }}</span>
      <span v-else class="no">{{ t('wallet.slip.no', { n: slipNo(deal) }) }}</span>
    </span>
    <span class="stub">
      <span v-if="can" class="take"><span>{{ t('wallet.open.collect') }}</span></span>
      <SlipStamp v-else :deal="deal" :size="54" />
    </span>
  </span>
</template>

<style scoped>
@layer features {
  .slip { --stub: 72px; display: grid; grid-template-columns: minmax(0, 1fr) var(--stub); border-radius: 14px; background: linear-gradient(90deg, var(--slip-top) 5px, transparent 5px), var(--slip-paper); color: var(--slip-text); mask: radial-gradient(circle 7px at calc(100% - var(--stub)) 0, transparent 96%, black), radial-gradient(circle 7px at calc(100% - var(--stub)) 100%, transparent 96%, black); mask-composite: intersect; }
  .main { position: relative; isolation: isolate; min-width: 0; min-height: 104px; display: grid; grid-template-columns: minmax(0, 1fr); align-content: center; gap: 3px; padding: 12px 10px 12px 19px; overflow: hidden; }
  .waves { position: absolute; z-index: -1; top: 50%; right: -46px; width: 156px; height: 156px; translate: 0 -50%; color: var(--slip-top); opacity: 0.42; }
  .top { display: flex; justify-content: space-between; gap: 8px; font-size: 12px; color: var(--slip-soft); }
  .top span, .no { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .money { white-space: nowrap; font-variant-numeric: tabular-nums; }
  .money b { font-size: 26px; font-weight: 500; line-height: 1.25; }
  .money small { margin-inline-start: 4px; font-size: 13px; color: var(--slip-soft); }
  .note { font: 400 15.500px/1.4 var(--hand-neat); overflow-wrap: anywhere; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden; }
  .no { font-size: 11.500px; color: var(--slip-soft); font-variant-numeric: tabular-nums; }
  .stub { position: relative; display: grid; place-items: center; border-inline-start: 2px dashed rgb(var(--slip-line-rgb) / 0.35); }
  .take { width: 100%; height: 100%; display: grid; place-items: center; padding: 10px 0; background: linear-gradient(160deg, var(--slip-top), var(--slip-body)); color: var(--slip-ink); font-size: 17px; font-weight: 500; line-height: 1.5; }
  /* 一個字一行，直的。 */
  .take span { width: 1em; overflow-wrap: anywhere; }
  @container (max-width: 240px) {
    .slip { --stub: 58px; }
    .main { padding-inline: 16px 8px; }
    .money b { font-size: 21px; }
    .stub :deep([data-part='stamp']) { scale: 0.86; }
  }
  @media (prefers-reduced-motion: no-preference) {
    .take { background-image: linear-gradient(115deg, transparent 42%, rgb(var(--purse-shine-rgb) / 0.4) 50%, transparent 58%), linear-gradient(160deg, var(--slip-top), var(--slip-body)); background-size: 300% 100%, 100% 100%; animation: glint 3.400s ease-in-out infinite; }
    @keyframes glint { 0%, 55% { background-position: 130% 0, 0 0; } 90%, 100% { background-position: -40% 0, 0 0; } }
  }
}
</style>
