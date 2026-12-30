<script setup lang="ts">
// 聊天裡的一張：紅包是信封，轉帳是單子（SlipCard），禮物是包好的盒子（你送的看得到是什麼）。點了打開。
import { computed, ref } from 'vue'
import type { ChatLinkContext, ShareCard } from '@/core/feature'
import { useI18n } from '@/core/i18n'
import { GiftArt } from '@/ui'
import { useDeal } from '../composables/useWallet'
import { isOpen, partsOf, taken, yuan } from '../logic/deals'
import DealOpener from './DealOpener.vue'
import GiftBox from './GiftBox.vue'
import SlipCard from './SlipCard.vue'

const props = defineProps<{ card: ShareCard; mine: boolean; context?: ChatLinkContext }>()
const { t } = useI18n()
const id = computed(() => props.card.view!.ref)
const { deal, now, nameOf } = useDeal(() => id.value)
const open = ref(false)
const kind = computed(() => (deal.value?.ask ? 'ask' : deal.value?.kind ?? (props.card.icon === 'gift' ? 'gift' : 'red')))
/** 拆過、領過、退回的顏色變淡。 */
const used = computed(() => {
  const d = deal.value
  return !d || !isOpen(d) || (partsOf(d) > 1 && taken(d, now.value).some((x) => x.who === 'me'))
})
const line = computed(() => {
  const d = deal.value
  if (!d) return t('wallet.deal.late')
  if (d.ask) return t(`wallet.deal.ask${d.state ? { done: 'Done', back: 'Back', late: 'Late' }[d.state] : 'Mine'}`)
  if (d.state === 'back' || d.state === 'late') return t(`wallet.deal.${d.state}`)
  if (d.kind === 'gift') return t(`wallet.deal.${d.state ? 'giftDone' : props.mine ? 'giftMine' : 'giftOpen'}`)
  const rows = taken(d, now.value)
  const got = rows.find((x) => x.who === 'me')
  if (got) return t('wallet.deal.take', { n: yuan(got.cents) })
  if (partsOf(d) > 1) return props.mine ? t('wallet.deal.some', { a: rows.length, b: partsOf(d) }) : t(`wallet.deal.${d.state ? 'empty' : 'open'}`)
  return t(`wallet.deal.${d.state ? 'mineDone' : props.mine ? 'mineOpen' : 'open'}`)
})
const shut = computed(() => kind.value === 'gift' && !props.mine && deal.value?.state !== 'done')
const words = computed(() => {
  const d = deal.value
  if (d?.item) return shut.value ? t('wallet.deal.surprise') : d.item.name
  return (d?.note ?? props.card.note) || t('wallet.send.luckyNote')
})
/** 轉帳單上面那行：轉給誰、誰轉來的。 */
const slip = computed(() => {
  const d = deal.value
  return d?.kind === 'transfer' ? { deal: d, title: d.from === 'me' ? t('wallet.open.transferMine', { name: nameOf(d.to) }) : t('wallet.open.transfer', { name: nameOf(d.from) }) } : undefined
})
</script>

<template>
  <button type="button" class="deal" data-part="deal" :data-kind="kind" :data-used="used || undefined" :data-state="deal?.state ?? 'open'" @click.stop="open = true">
    <SlipCard v-if="slip" v-bind="slip" />
    <template v-else>
      <span class="face">
        <span v-if="kind === 'red'" class="seal" aria-hidden="true"><i>{{ t('wallet.open.tap') }}</i></span>
        <GiftBox v-else-if="shut" :id="id" class="wrapped" :size="66" />
        <GiftArt v-else-if="deal?.item" :art="deal.item.art" :size="62" />
        <span class="text">
          <small v-if="kind === 'ask'">{{ t('wallet.deal.wants') }}</small>
          <b>{{ words }}</b>
          <span class="line">{{ line }}</span>
        </span>
      </span>
      <span class="foot">{{ kind === 'ask' ? t('wallet.money', { n: yuan(deal!.cents) }) : t(`wallet.thing.${kind}Plain`) }}</span>
    </template>
  </button>
  <DealOpener v-if="open" :id="id" v-model:open="open" in-chat />
</template>

<style scoped>
@layer features {
  .deal { --a: var(--packet-top); --b: var(--packet-body); --ink: var(--packet-ink); --ink-soft: var(--packet-ink-soft); position: relative; isolation: isolate; width: 238px; max-width: 100%; display: block; overflow: hidden; border-radius: 16px; background: linear-gradient(160deg, var(--a), var(--b)); color: var(--ink); text-align: start; text-shadow: none; box-shadow: 0 8px 18px -8px rgb(var(--packet-shade-rgb) / 0.45); }
  .deal:active { scale: 0.985; }
  /* 單子自己有紙的顏色和缺口。 */
  [data-kind='transfer'] { container-type: inline-size; width: 258px; overflow: visible; background: none; box-shadow: none; filter: drop-shadow(0 1px 1px rgb(var(--slip-shade-rgb) / 0.22)) drop-shadow(0 5px 12px rgb(var(--slip-shade-rgb) / 0.16)); }
  [data-kind='gift'], [data-kind='ask'] { --a: var(--packet-paper); --b: var(--packet-paper); --ink: var(--packet-paper-ink); --ink-soft: var(--packet-paper-soft); }
  /* 信封的封口。 */
  [data-kind='red']::before { content: ''; position: absolute; z-index: -1; inset: -64px -14% auto; height: 118px; border-radius: 50%; background: linear-gradient(transparent 40%, rgb(var(--packet-foil-rgb) / 0.2)); box-shadow: 0 1px 0 rgb(var(--packet-foil-rgb) / 0.4); }
  .face { min-height: 78px; display: flex; align-items: center; gap: 12px; padding: 13px 14px 12px; }
  .seal { width: 44px; height: 44px; flex: none; display: grid; place-items: center; border-radius: 50%; background: radial-gradient(circle at 34% 28%, var(--packet-paper), var(--packet-gold) 45%, var(--packet-gold-deep)); color: var(--packet-gold-ink); box-shadow: 0 2px 5px rgb(var(--packet-shade-rgb) / 0.4); }
  .seal i { font: 600 18px/1 var(--hand-neat); }
  .text { flex: 1; min-width: 0; display: grid; gap: 3px; }
  b { font-size: 15.5px; font-weight: 500; line-height: 1.35; overflow-wrap: anywhere; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden; }
  small, .line { font-size: 12px; line-height: 1.4; color: var(--ink-soft); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .foot { display: block; padding: 6px 14px 7px; border-top: 1px solid rgb(var(--packet-foil-rgb) / 0.34); font-size: 11.5px; color: var(--ink-soft); }
  .wrapped { margin: -4px 0 0 -2px; }
  /* 領過的像舊紅包，顏色褪掉，字換成深色。 */
  [data-used][data-kind='red'] { --a: var(--packet-old-top); --b: var(--packet-old-body); --ink: var(--packet-old-ink); --ink-soft: var(--packet-old-ink); box-shadow: none; }
  [data-used] .seal { filter: saturate(0.55); }
  @media (prefers-reduced-motion: no-preference) {
    .deal[data-state='open'] .wrapped { animation: nudge 3.600s ease-in-out infinite; transform-origin: 50% 90%; }
    @keyframes nudge { 0%, 76%, 100% { rotate: 0deg; } 81% { rotate: -5deg; } 87% { rotate: 5deg; } 93% { rotate: -3deg; } }
  }
}
</style>
