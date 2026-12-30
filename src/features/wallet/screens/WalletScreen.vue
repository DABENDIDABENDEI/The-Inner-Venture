<script setup lang="ts">
// 錢包：餘額、還沒拆的、帳單和禮物。?deal=編號 直接打開那一筆。
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from '@/core/i18n'
import { AppScreen, AsyncBlock, Icon, SegmentTabs, useKept } from '@/ui'
import BillList from '../components/BillList.vue'
import DealOpener from '../components/DealOpener.vue'
import GiftBox from '../components/GiftBox.vue'
import GiftShelf from '../components/GiftShelf.vue'
import PurseCard from '../components/PurseCard.vue'
import TopUpSheet from '../components/TopUpSheet.vue'
import { useWallet } from '../composables/useWallet'
import { waitingFor } from '../logic/deals'
import type { Deal } from '../types'

const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const { deals, bills, cents, nameOf, loading, error, reload } = useWallet()
const tab = useKept('tab', 'bills')
const topping = ref(false)
const opened = ref(false)
const picked = ref('')
const waiting = computed(() => waitingFor(deals.value, 'me'))
const line = (d: Deal): string => (d.item ? t('wallet.home.from', { name: nameOf(d.from) }) : t(`wallet.open.${d.kind === 'red' ? 'red' : 'transfer'}`, { name: nameOf(d.from) }))
function show(id: string): void {
  picked.value = id
  opened.value = true
}
watch(() => route.query.deal, (id) => { if (typeof id === 'string' && id) show(id) }, { immediate: true })
// 關掉以後網址也拿掉，返回時才不會又打開。
watch(opened, (on) => { if (!on && route.query.deal) void router.replace({ query: { ...route.query, deal: undefined } }) })
</script>

<template>
  <AppScreen screen="wallet-home" feature="wallet" :title="t('wallet.name')" back-to="/" frost>
    <AsyncBlock :loading="loading" :error="error" @retry="reload">
      <PurseCard :cents="cents" @top-up="topping = true" />
      <section v-if="waiting.length" class="waiting" :aria-label="t('wallet.home.waiting')">
        <button v-for="d in waiting" :key="d.id" type="button" data-part="waiting" :data-kind="d.kind" @click="show(d.id)">
          <GiftBox v-if="d.item" :id="d.id" :size="54" /><span v-else class="seal" aria-hidden="true"><Icon v-if="d.kind === 'transfer'" name="swap" :size="22" /><template v-else>{{ t('wallet.open.tap') }}</template></span>
          <span><b>{{ t(d.kind === 'transfer' ? 'wallet.slip.stamp.open' : 'wallet.home.way') }}</b><small>{{ line(d) }}</small></span>
        </button>
      </section>
      <SegmentTabs v-model="tab" class="tabs" look="line" :label="t('wallet.name')" :items="[{ id: 'bills', label: t('wallet.home.bills') }, { id: 'gifts', label: t('wallet.home.gifts') }]" />
      <BillList v-if="tab === 'bills'" :bills="bills" :name-of="nameOf" @open="show" />
      <GiftShelf v-else :deals="deals" :name-of="nameOf" @open="show" />
    </AsyncBlock>
    <TopUpSheet v-model:open="topping" />
    <DealOpener v-if="opened" :id="picked" v-model:open="opened" />
  </AppScreen>
</template>

<style scoped>
@layer features {
  .waiting { display: flex; gap: 10px; overflow-x: auto; margin: 14px calc(var(--edge) * -1) 0; padding: 2px var(--edge) 6px; scrollbar-width: none; }
  .waiting button { flex: 1 0 min(224px, 78%); min-width: 0; min-height: 78px; display: flex; align-items: center; gap: 13px; padding: 10px 16px; border-radius: 20px; border: 1px solid var(--row-border); background: var(--row-bg); text-align: start; }
  .waiting button:active { scale: 0.98; }
  .waiting span:last-child { min-width: 0; display: grid; gap: 2px; }
  b { font-size: 15px; font-weight: 500; }
  small { font-size: 12.500px; color: var(--text-soft); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .seal { width: 46px; height: 58px; flex: none; display: grid; place-items: center; border-radius: 9px; background: radial-gradient(circle at 50% 46%, var(--packet-gold) 0 14px, transparent 15px), linear-gradient(var(--packet-top), var(--packet-body)); color: var(--packet-gold-ink); font: 600 15px/1 var(--hand-neat); }
  [data-kind='transfer'] .seal { background: linear-gradient(var(--slip-top), var(--slip-body)); color: var(--slip-ink); }
  .tabs { margin-top: 18px; }
}
</style>
