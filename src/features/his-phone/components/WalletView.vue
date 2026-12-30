<script setup lang="ts">
// 他的錢包：卡片上是餘額和這個月花了多少，再來是你送他的禮物，下面照日子排的帳單。點一筆可以拿去問他。
import { computed, onMounted, ref } from 'vue'
import { currentLocale, formatTime, useI18n } from '@/core/i18n'
import { callMe, meFor } from '@/core/identity'
import { usePeek } from '../composables/usePeek'
import { useDay } from '../composables/useWhen'
import { byDay } from '../logic/when'
import { GiftArt } from '@/ui'
import type { Bill, HisGift, HisMoney } from '../types'
import AppPage from './AppPage.vue'
import AskButton from './AskButton.vue'

const props = defineProps<{ data: HisMoney }>()
const { t } = useI18n()
const day = useDay()
const { owner, saw } = usePeek()
const user = ref('')
onMounted(async () => { user.value = callMe(await meFor({ characterId: owner.value?.id })) })
const days = computed(() => byDay(props.data.bills))
const month = new Date().getMonth()
const spent = computed(() => -props.data.bills.filter((b) => b.amount < 0 && new Date(b.at).getMonth() === month).reduce((n, b) => n + b.amount, 0))
const money = (n: number, sign = false): string => new Intl.NumberFormat(currentLocale(), { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2, signDisplay: sign ? 'exceptZero' : 'auto' }).format(n)
const picked = ref<string>()
function pick(b: Bill): void {
  picked.value = picked.value === b.id ? undefined : b.id
  if (picked.value) saw(t('his-phone.seen.bill', { what: b.what, amount: money(b.amount) }))
}
const held = computed(() => props.data.gifts.find((g) => g.id === picked.value))
function hold(g: HisGift): void {
  picked.value = picked.value === g.id ? undefined : g.id
  if (picked.value) saw(t('his-phone.seen.gift', { what: g.name }))
}
</script>

<template>
  <AppPage :title="t('his-phone.apps.wallet')">
    <div v-if="data.bills.length || data.cents !== undefined" class="card">
      <span class="name">{{ owner?.name }}</span>
      <template v-if="data.cents !== undefined"><span class="sum">{{ money(data.cents / 100) }}</span><span class="small">{{ t('his-phone.wallet.balance') }} · {{ t('his-phone.wallet.spent', { n: money(spent) }) }}</span></template>
      <template v-else><span class="sum">{{ money(spent) }}</span><span class="small">{{ t('his-phone.wallet.month') }}</span></template>
    </div>
    <section v-if="data.gifts.length" class="day" data-part="kept-gifts">
      <h2>{{ t('his-phone.wallet.gifts', { name: user }) }}</h2>
      <div class="list gifts"><button v-for="g in data.gifts" :key="g.id" type="button" :aria-expanded="picked === g.id" @click="hold(g)"><GiftArt :art="g.art" :size="64" /><span>{{ g.name }}</span></button></div>
      <div v-if="held" class="tag"><p v-if="held.note">{{ held.note }}</p><AskButton :title="held.name" :note="t('his-phone.wallet.gifts', { name: user })" :text="t('his-phone.ask.gift', { what: held.name })" /></div>
    </section>
    <section v-for="d in days" :key="d.day" class="day">
      <h2>{{ day(d.day) }}</h2>
      <div class="list">
        <template v-for="b in d.rows" :key="b.id">
          <button type="button" class="row" data-part="list-row" :aria-expanded="picked === b.id" @click="pick(b)">
            <span class="what">{{ b.what }}<small>{{ formatTime(new Date(b.at)) }}</small></span><span class="much" :data-in="b.amount > 0 || undefined">{{ money(b.amount, true) }}</span>
          </button>
          <div v-if="picked === b.id" class="more"><AskButton :title="b.what" :note="money(b.amount, true)" :text="t('his-phone.ask.bill', { what: b.what, amount: money(b.amount) })" /></div>
        </template>
      </div>
    </section>
    <p v-if="!data.bills.length && !data.gifts.length" class="none">{{ t('common.empty') }}</p>
  </AppPage>
</template>

<style scoped>
@layer features {
  .card { position: relative; height: 168px; padding: 18px 20px; display: flex; flex-direction: column; overflow: hidden; border-radius: 22px; color: rgb(var(--his-ink-rgb)); background: linear-gradient(135deg, var(--his-accent), var(--his-mid) 62%, var(--his-near)); box-shadow: 0 20px 34px -22px rgb(var(--his-shade-rgb) / 0.8); }
  .card::before, .card::after { content: ''; position: absolute; width: 240px; height: 240px; right: -84px; top: -112px; border-radius: 50%; background: rgb(var(--his-ink-rgb) / 0.09); }
  .card::after { right: -136px; top: -18px; }
  .name { font-size: 16px; font-weight: 500; }
  .sum { margin-top: auto; font-size: 38px; font-weight: var(--weight-light); line-height: 1.15; font-variant-numeric: tabular-nums; }
  .small { font-size: 13px; opacity: 0.85; }
  .day { margin-top: 20px; }
  h2 { padding: 0 4px 7px; font-size: 13.5px; font-weight: 500; color: rgb(var(--his-text-rgb) / 0.58); }
  .list { border-radius: 16px; overflow: hidden; background: var(--his-card); }
  .row { width: 100%; min-height: 60px; padding: 10px 16px; display: flex; align-items: center; gap: 12px; text-align: start; color: inherit; }
  .row:active { background: rgb(var(--his-text-rgb) / 0.06); }
  .row:not(:first-child) { box-shadow: 0 -1px 0 rgb(var(--his-text-rgb) / 0.08); }
  .what { flex: 1; min-width: 0; font-size: 15.5px; line-height: 1.4; }
  small { display: block; margin-top: 1px; font-size: 12.5px; color: rgb(var(--his-text-rgb) / 0.5); }
  .much { font-size: 16.5px; font-variant-numeric: tabular-nums; }
  .much[data-in] { color: var(--his-accent); }
  .more { padding: 0 16px 13px; display: flex; }
  .gifts { display: flex; gap: 4px; overflow-x: auto; padding: 12px 10px 10px; scrollbar-width: none; }
  .gifts button { width: 84px; flex: none; display: grid; justify-items: center; gap: 4px; padding: 4px 2px; border-radius: 14px; color: inherit; font-size: 12.500px; }
  .gifts button[aria-expanded='true'] { background: rgb(var(--his-text-rgb) / 0.07); }
  .gifts span { max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .tag { display: grid; justify-items: start; gap: 10px; margin-top: 8px; padding: 14px 16px; border-radius: 16px; background: var(--his-paper); font-size: 14.500px; line-height: 1.6; white-space: pre-line; }
  .none { padding: 60px 0; text-align: center; font-size: 15px; color: rgb(var(--his-text-rgb) / 0.55); }
}
</style>
