<script setup lang="ts">
// 帳單：一個月一段。和角色有關的可以點開看那一筆。
import { computed } from 'vue'
import { useI18n, formatMonthDayWeekday, formatTime } from '@/core/i18n'
import { EmptyState, GiftArt, Icon, type IconName } from '@/ui'
import { BILL_ICON, byMonth } from '../logic/bills'
import { yuan } from '../logic/deals'
import { billTitle } from '../logic/words'
import type { Bill } from '../types'

const props = defineProps<{ bills: Bill[]; nameOf: (id: string) => string }>()
const emit = defineEmits<{ open: [deal: string] }>()
const { t } = useI18n()
const months = computed(() => byMonth(props.bills))
const when = (at: number): string => `${formatMonthDayWeekday(new Date(at))} ${formatTime(new Date(at))}`
const sub = (b: Bill): string => [b.kind === 'gift' ? t('wallet.bill.giftTo', { text: b.text, name: props.nameOf(b.other!) }) : b.kind === 'plan' ? b.text : '', when(b.at)].filter(Boolean).join(' · ')
</script>

<template>
  <EmptyState v-if="!bills.length" :text="t('wallet.home.noBills')" />
  <section v-for="m in months" :key="m.key" class="month">
    <header><b>{{ m.title }}</b><span>{{ t('wallet.home.month', { spent: yuan(Math.max(0, m.spent)), got: yuan(m.got) }) }}</span></header>
    <component :is="b.deal ? 'button' : 'div'" v-for="b in m.rows" :key="b.id" :type="b.deal ? 'button' : undefined" class="row" data-part="bill" :data-kind="b.kind" @click="b.deal && emit('open', b.deal)">
      <span class="pic" :data-wrap="b.kind === 'red' || b.kind === 'transfer' ? 'cloth' : undefined" :data-tint="b.kind === 'red' || b.kind === 'transfer' ? b.kind : undefined"><GiftArt v-if="b.art" :art="b.art" :size="38" /><Icon v-else :name="BILL_ICON[b.kind] as IconName" :size="21" /></span>
      <span class="text"><b>{{ billTitle(b, nameOf(b.other ?? '')) }}</b><small>{{ sub(b) }}</small></span>
      <span class="n" :data-in="b.cents > 0 || undefined">{{ b.cents > 0 ? '+' : '−' }}{{ yuan(b.cents) }}</span>
    </component>
  </section>
</template>

<style scoped>
@layer features {
  .month { padding-top: 16px; }
  header { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; padding: 0 2px 6px; font-size: 12px; color: var(--text-soft); font-variant-numeric: tabular-nums; }
  header b { font-size: 15px; font-weight: 500; color: var(--text); }
  .row { width: 100%; min-height: 62px; display: flex; align-items: center; gap: 12px; padding: 8px 2px; border-bottom: 1px solid var(--hairline); text-align: start; }
  button.row:active { opacity: 0.7; }
  .pic { width: 42px; height: 42px; flex: none; display: grid; place-items: center; border-radius: 14px; background: var(--ghost-bg); }
  /* 紅包和轉帳是一小塊縫線的布。 */
  .pic[data-tint] { position: relative; border: 2px solid var(--w-line); background: var(--w-weave), var(--tint); color: var(--w-on); }
  .pic[data-tint]::after { content: ''; position: absolute; inset: 2px; border: 1.500px dashed var(--w-thread); border-radius: 10px; opacity: 0.9; }
  .text { flex: 1; min-width: 0; display: grid; gap: 2px; }
  .text > * { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .text b { font-size: 14.500px; font-weight: 400; }
  small { font-size: 11.500px; color: var(--text-soft); }
  .n { flex: none; font-size: 15.500px; font-variant-numeric: tabular-nums; }
  .n[data-in] { color: var(--accent); }
}
</style>
