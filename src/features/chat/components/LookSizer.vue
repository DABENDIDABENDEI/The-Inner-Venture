<script setup lang="ts">
// 字體大小：六段的滑桿，第二段是標準。
import { useI18n } from '@/core/i18n'
import { DEFAULT_LOOK, SIZES } from '../looks'

const size = defineModel<number>({ required: true })
const { t } = useI18n()
const last = SIZES.length - 1
const name = (i: number): string => (i === DEFAULT_LOOK.size ? t('chat.look.standard') : t('chat.look.step', { n: i + 1 }))
</script>

<template>
  <div class="sizer">
    <div class="marks" aria-hidden="true">
      <span class="small">{{ t('chat.look.small') }}</span>
      <span class="mid" :style="{ left: `${(DEFAULT_LOOK.size / last) * 100}%` }">{{ t('chat.look.standard') }}</span>
      <span class="big">{{ t('chat.look.big') }}</span>
    </div>
    <div class="line">
      <i v-for="n in SIZES.length" :key="n" :style="{ left: `${((n - 1) / last) * 100}%` }" />
      <input v-model.number="size" type="range" min="0" :max="last" step="1" :aria-label="t('chat.look.tabs.size')" :aria-valuetext="name(size)">
    </div>
  </div>
</template>

<style scoped>
@layer features {
  /* 兩端各讓半個圓鈕，刻度才會對準圓心。 */
  .sizer { --knob: 28px; padding: 18px calc(var(--knob) / 2 + 6px) 12px; }
  .marks { position: relative; height: 34px; }
  .marks span { position: absolute; bottom: 4px; line-height: 1; transform: translateX(-50%); white-space: nowrap; }
  .small { left: 0; font-size: 14px; }
  .mid { font-size: 16px; }
  .big { left: 100%; font-size: 25px; }
  .big:lang(en) { left: calc(100% + var(--knob) / 2); transform: translateX(-100%); }
  .small:lang(en) { left: calc(var(--knob) / -2); transform: none; }
  .line { position: relative; height: 44px; }
  .line::before, i { content: ''; position: absolute; top: 50%; background: var(--track); }
  .line::before { left: 0; right: 0; height: 2px; margin-top: -1px; }
  i { width: 2px; height: 14px; margin: -7px 0 0 -1px; }
  input { position: absolute; left: calc(var(--knob) / -2); width: calc(100% + var(--knob)); max-width: none; height: 100%; touch-action: pan-y; }
  input::-webkit-slider-runnable-track { background: none; }
  input::-moz-range-track { background: none; }
  input::-webkit-slider-thumb { width: var(--knob); height: var(--knob); margin-top: -12px; box-shadow: 0 1px 5px rgb(var(--shadow-rgb) / 32%); }
  input::-moz-range-thumb { width: var(--knob); height: var(--knob); }
}
</style>
