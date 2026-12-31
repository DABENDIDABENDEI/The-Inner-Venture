<script setup lang="ts">
// 錢包 App 最上面的餘額卡：一個縫了線的零錢包，顏色跟著套組。數字變動時慢慢跳過去。
import { onUnmounted, ref, watch } from 'vue'
import { formatNumber, useI18n } from '@/core/i18n'
import { Icon } from '@/ui'
import ClaspArt from './art/ClaspArt.vue'
import EdgeLine from './art/EdgeLine.vue'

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
  <section class="purse" data-part="purse" data-wrap="cloth">
    <EdgeLine :gap="7" /><ClaspArt class="clasp" wrap="cloth" />
    <span class="label">{{ t('wallet.home.label') }}</span>
    <p :aria-label="`${whole(cents)}.${rest(cents)}`"><span class="big">{{ whole(shown) }}</span><span class="small">.{{ rest(shown) }}</span></p>
    <button type="button" data-act="top-up" @click="emit('topUp')"><Icon name="plus" :size="16" />{{ t('wallet.home.topUp') }}</button>
  </section>
</template>

<style scoped>
@layer features {
  .purse { --r: 30px; --seam: var(--purse-seam); --tint: color-mix(in srgb, var(--purse) 80%, var(--w-line)); position: relative; isolation: isolate; min-height: 158px; display: flex; flex-direction: column; justify-content: center; gap: 4px; margin: 44px 9px 0 4px; padding: 26px 26px 22px; border: var(--w-rim) solid var(--w-line); border-radius: var(--r); background: var(--w-weave), var(--purse); color: var(--purse-ink); text-shadow: none; box-shadow: 0 0 0 3px var(--w-halo), var(--w-drop); font-family: var(--font-round); }
  .clasp { position: absolute; top: -42px; left: 50%; width: 128px; translate: -50% 0; }
  .label { font-size: 13.500px; font-weight: 700;  }
  p { font-variant-numeric: tabular-nums; line-height: 1.1; }
  .big { font-size: 46px; font-weight: 700; }
  .small { font-size: 26px; font-weight: 700; }
  button { position: absolute; right: 20px; top: 50%; translate: 0 -50%; height: 44px; display: flex; align-items: center; gap: 5px; padding: 0 17px; border: 2px solid var(--w-line); border-radius: 22px; background: var(--w-halo); color: var(--w-line); font: 700 15px/1 var(--font-round); }
}
</style>
