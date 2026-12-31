<script setup lang="ts">
// 錢包：餘額、還沒拆的、帳單和禮物。?deal=編號 直接打開那一筆。
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from '@/core/i18n'
import { AppScreen, AsyncBlock, SegmentTabs, useKept } from '@/ui'
import WrapArt from '../components/art/WrapArt.vue'
import BillList from '../components/BillList.vue'
import DealOpener from '../components/DealOpener.vue'
import GiftShelf from '../components/GiftShelf.vue'
import PurseCard from '../components/PurseCard.vue'
import StateTag from '../components/StateTag.vue'
import TopUpSheet from '../components/TopUpSheet.vue'
import WrapPatch from '../components/WrapPatch.vue'
import { useWallet } from '../composables/useWallet'
import { waitingFor } from '../logic/deals'
import { stateOf } from '../logic/state'
import { titleOf } from '../logic/words'
import { wrapOf } from '../logic/wraps'

const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const { deals, bills, cents, nameOf, loading, error, reload } = useWallet()
const tab = useKept('tab', 'bills')
const topping = ref(false)
const opened = ref(false)
const picked = ref('')
const waiting = computed(() => waitingFor(deals.value, 'me'))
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
        <WrapPatch v-for="d in waiting" :key="d.id" as="button" type="button" class="tile" :wrap="wrapOf(d)" :tint="d.kind" data-part="waiting" :data-kind="d.kind" @click="show(d.id)">
          <WrapArt :kind="d.kind" :wrap="wrapOf(d)" :size="58" /><span class="text"><b>{{ titleOf(d, nameOf) }}</b><StateTag :state="stateOf(d)" /></span>
        </WrapPatch>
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
  .waiting { display: flex; gap: 16px; overflow-x: auto; margin: 12px calc(var(--edge) * -1) 0; padding: 8px calc(var(--edge) + 4px) 14px; scrollbar-width: none; }
  /* 不只一張時，右邊淡出，看得出來可以往旁邊滑。 */
  .waiting:has(> :nth-child(2)) { padding-inline-end: calc(var(--edge) + 38px); mask-image: linear-gradient(to left, transparent var(--edge), #000 calc(var(--edge) + 34px)); }
  .tile { flex: 1 0 min(236px, 80%); min-width: 0; min-height: 88px; display: flex; align-items: center; gap: 12px; padding: 12px 16px 12px 14px; text-align: start; font-family: var(--font-round); }
  .tile:active { scale: 0.98; }
  .text { min-width: 0; display: grid; justify-items: start; gap: 6px; }
  b { max-width: 100%; font-size: 15px; font-weight: 700; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .tabs { margin-top: 12px; }
}
</style>
