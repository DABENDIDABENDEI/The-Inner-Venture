<script setup lang="ts">
// 主畫面的錢包：有還沒拆的就放盒子或紅包，點了直接拆；沒有就是最近收到的禮物。寬的左邊多了餘額。
import { computed } from 'vue'
import { featureRoute, type WidgetSize } from '@/core/feature'
import { useI18n } from '@/core/i18n'
import { GiftArt, GlassCard, Icon } from '@/ui'
import GiftBox from '../components/GiftBox.vue'
import { useWallet } from '../composables/useWallet'
import { isGiftOf, payerOf, waitingFor, yuan } from '../logic/deals'

const props = defineProps<{ size?: WidgetSize }>()
const { t } = useI18n()
const { deals, cents, nameOf } = useWallet()
const waiting = computed(() => waitingFor(deals.value, 'me'))
const gifts = computed(() => deals.value.filter((d) => isGiftOf(d, 'me')))
const first = computed(() => waiting.value[0])
const wide = computed(() => props.size === '4x2')
const last = computed(() => gifts.value[0])
const title = computed(() => (first.value ? t('wallet.widget.waiting', { n: waiting.value.length }) : last.value?.item!.name ?? t('wallet.name')))
const line = computed(() => {
  const d = first.value ?? last.value
  return d ? t('wallet.home.from', { name: nameOf(payerOf(d)) }) : t('wallet.widget.none')
})
const to = computed(() => featureRoute('wallet', 'home', first.value ? { deal: first.value.id } : last.value ? { deal: last.value.id } : {}))
</script>

<template>
  <GlassCard class="w" :data-size="size" pad="0">
    <div class="in">
      <RouterLink v-if="wide" class="purse" :to="featureRoute('wallet', 'home')"><small>{{ t('wallet.home.balance') }}</small><b>{{ yuan(cents) }}</b><span class="mini"><GiftArt v-for="d in gifts.slice(0, 4)" :key="d.id" :art="d.item!.art" :size="34" /></span></RouterLink>
      <RouterLink class="gift" :to="to">
        <GiftBox v-if="first?.item" :id="first.id" :size="84" class="new" />
        <span v-else-if="first" class="seal new" aria-hidden="true">{{ t('wallet.open.tap') }}</span>
        <GiftArt v-else-if="last" :art="last.item!.art" :size="84" />
        <Icon v-else name="gift" :size="42" />
        <span class="text"><b>{{ title }}</b><small>{{ line }}</small></span>
      </RouterLink>
    </div>
  </GlassCard>
</template>

<style scoped>
@layer features {
  .w { height: var(--square-height, 168px); overflow: hidden; }
  .in { height: 100%; display: flex; }
  a { color: inherit; text-decoration: none; }
  .gift { flex: 1; min-width: 0; display: flex; flex-direction: column; align-items: center; justify-content: space-evenly; padding: 13px 14px 12px; }
  .text { width: 100%; display: grid; gap: 1px; text-align: center; }
  .text > *, .purse > small { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .text b { font-size: 13.500px; font-weight: 500; }
  small { font-size: 11.500px; color: var(--text-soft); }
  .seal { width: 60px; height: 80px; display: grid; place-items: center; border-radius: 11px; background: radial-gradient(circle at 50% 46%, var(--packet-gold) 0 17px, transparent 18px), linear-gradient(var(--packet-top), var(--packet-body)); color: var(--packet-gold-ink); font: 600 18px/1 var(--hand-neat); text-shadow: none; }
  .purse { flex: 1.150; min-width: 0; display: grid; align-content: center; gap: 4px; padding: 16px 8px 14px 20px; }
  .purse b { font-size: clamp(22px, 7.400vw, 30px); font-weight: 500; font-variant-numeric: tabular-nums; line-height: 1.2; }
  .mini { display: flex; gap: 2px; margin-top: 8px; min-height: 34px; }
  @media (prefers-reduced-motion: no-preference) {
    .new { animation: nudge 4.200s ease-in-out infinite; transform-origin: 50% 90%; }
    @keyframes nudge { 0%, 78%, 100% { rotate: 0deg; } 83% { rotate: -6deg; } 89% { rotate: 6deg; } 95% { rotate: -3deg; } }
  }
}
</style>
