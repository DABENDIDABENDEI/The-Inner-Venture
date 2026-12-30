<script setup lang="ts">
// 他今天用手機的時間：總共多久、哪個 App 最久、拿起幾次。
import { computed, onMounted } from 'vue'
import { useI18n } from '@/core/i18n'
import { usePeek } from '../composables/usePeek'
import { useWhen } from '../composables/useWhen'
import type { Usage } from '../types'
import AppPage from './AppPage.vue'
import AskButton from './AskButton.vue'

const props = defineProps<{ data: Usage[] }>()
const { t } = useI18n()
const when = useWhen()
const { saw } = usePeek()
const usage = computed(() => props.data[0])
const total = computed(() => usage.value?.apps.reduce((n, a) => n + a.minutes, 0) ?? 0)
const span = (m: number): string => (m < 60 ? t('his-phone.usage.minutes', { m }) : t('his-phone.usage.hours', { h: Math.floor(m / 60), m: m % 60 }))
onMounted(() => { if (usage.value?.note) saw(t('his-phone.seen.usage', { text: usage.value.note })) })
</script>

<template>
  <AppPage :title="t('his-phone.apps.usage')" :sub="usage && t('his-phone.updated', { time: when(usage.at) })">
    <template v-if="usage">
      <section class="box">
        <p class="small">{{ t('his-phone.usage.total') }}</p><p class="total">{{ span(total) }}</p>
        <div class="stack" aria-hidden="true"><i v-for="(a, i) in usage.apps" :key="a.name" :data-n="i" :style="{ flexGrow: a.minutes }" /></div>
        <div v-for="(a, i) in usage.apps" :key="a.name" class="app" data-part="list-row"><i :data-n="i" /><span>{{ a.name }}</span><b>{{ span(a.minutes) }}</b></div>
      </section>
      <section class="box pick"><p class="small">{{ t('his-phone.usage.pickups') }}</p><p class="total">{{ usage.pickups }}</p></section>
      <template v-if="usage.note"><p class="note">{{ usage.note }}</p><div class="acts"><AskButton :title="t('his-phone.apps.usage')" :note="usage.note" :text="t('his-phone.ask.usage', { text: usage.note })" /></div></template>
    </template>
    <p v-else class="none">{{ t('common.empty') }}</p>
  </AppPage>
</template>

<style scoped>
@layer features {
  .box { padding: 16px 18px; border-radius: 20px; background: var(--his-card); }
  .box + .box { margin-top: 12px; display: flex; align-items: baseline; justify-content: space-between; }
  .small { font-size: 14px; color: rgb(var(--his-text-rgb) / 0.6); }
  .total { font-size: 33px; font-weight: var(--weight-light); line-height: 1.3; font-variant-numeric: tabular-nums; }
  .stack { height: 20px; margin: 12px 0 6px; display: flex; gap: 2.5px; overflow: hidden; border-radius: 8px; }
  .stack i { flex: 1 1 0; animation: grow 0.7s cubic-bezier(.2, .8, .2, 1) both; transform-origin: left; }
  [data-n] { background: color-mix(in srgb, var(--his-accent) 22%, var(--his-card)); }
  [data-n='0'] { background: var(--his-accent); }
  [data-n='1'] { background: color-mix(in srgb, var(--his-accent) 68%, var(--his-card)); }
  [data-n='2'] { background: color-mix(in srgb, var(--his-accent) 45%, var(--his-card)); }
  .app { min-height: 44px; display: flex; align-items: center; gap: 11px; font-size: 15.5px; }
  .app i { width: 12px; height: 12px; border-radius: 4px; }
  .app span { flex: 1; min-width: 0; }
  .app b { font-weight: 400; font-variant-numeric: tabular-nums; color: rgb(var(--his-text-rgb) / 0.62); }
  .note { margin: 20px 6px 0; font-size: 16px; line-height: 1.75; }
  .acts { margin: 14px 4px 0; display: flex; }
  .none { padding: 60px 0; text-align: center; font-size: 15px; color: rgb(var(--his-text-rgb) / 0.55); }
  @keyframes grow { from { transform: scaleX(0); } }
  @media (prefers-reduced-motion: reduce) { .stack i { animation: none; } }
}
</style>
