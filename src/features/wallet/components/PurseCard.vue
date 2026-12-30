<script setup lang="ts">
// 錢包 App 最上面的餘額卡。數字變動時慢慢跳過去。
import { onUnmounted, ref, watch } from 'vue'
import { formatNumber, useI18n } from '@/core/i18n'
import { Icon } from '@/ui'

const props = defineProps<{ cents: number }>()
const emit = defineEmits<{ topUp: [] }>()
const { t } = useI18n()
const shown = ref(props.cents)
let frame = 0
const RUN = 600
watch(() => props.cents, (to, from) => {
  cancelAnimationFrame(frame)
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { shown.value = to; return }
  const start = performance.now()
  const step = (now: number): void => {
    const p = Math.min(1, (now - start) / RUN)
    shown.value = Math.round(from + (to - from) * (1 - (1 - p) ** 3))
    if (p < 1) frame = requestAnimationFrame(step)
  }
  frame = requestAnimationFrame(step)
})
onUnmounted(() => cancelAnimationFrame(frame))
const whole = (n: number): string => formatNumber(Math.floor(n / 100))
const rest = (n: number): string => String(n % 100).padStart(2, '0')
</script>

<template>
  <section class="purse" data-part="purse">
    <span class="label">{{ t('wallet.home.label') }}</span>
    <p :aria-label="`${whole(cents)}.${rest(cents)}`"><span class="big">{{ whole(shown) }}</span><span class="small">.{{ rest(shown) }}</span></p>
    <button type="button" data-act="top-up" @click="emit('topUp')"><Icon name="plus" :size="16" />{{ t('wallet.home.topUp') }}</button>
  </section>
</template>

<style scoped>
@layer features {
  .purse { position: relative; isolation: isolate; overflow: hidden; min-height: 158px; display: flex; flex-direction: column; justify-content: center; gap: 4px; margin-top: 6px; padding: 22px 24px; border-radius: 26px; background: linear-gradient(118deg, var(--purse-1), var(--purse-2) 52%, var(--purse-3)); color: var(--purse-ink); text-shadow: none; box-shadow: 0 16px 30px -18px rgb(var(--shadow-rgb) / 0.7); }
  .purse::before { content: ''; position: absolute; z-index: -1; width: 260px; height: 260px; right: -70px; top: -120px; border-radius: 50%; background: radial-gradient(closest-side, rgb(var(--purse-shine-rgb) / 0.34), transparent); }
  .purse::after { content: ''; position: absolute; z-index: -1; inset: auto -10% -78px 34%; height: 150px; border-radius: 50%; border: 1px solid rgb(var(--purse-shine-rgb) / 0.4); box-shadow: 0 -16px 0 -1px rgb(var(--purse-shine-rgb) / 0.08), 0 -34px 0 -1px rgb(var(--purse-shine-rgb) / 0.06); }
  .label { font-size: 13px; color: var(--purse-ink-soft); }
  p { font-variant-numeric: tabular-nums; line-height: 1.1; }
  .big { font-size: 44px; font-weight: 500; letter-spacing: -0.5px; }
  .small { font-size: 24px; }
  button { position: absolute; right: 18px; top: 50%; translate: 0 -50%; height: 44px; display: flex; align-items: center; gap: 5px; padding: 0 17px; border-radius: var(--radius-pill); background: var(--purse-ink); color: var(--purse-1); font-size: 14px; font-weight: 500; }
}
</style>
