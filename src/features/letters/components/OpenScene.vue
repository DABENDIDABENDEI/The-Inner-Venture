<script setup lang="ts">
// 拆信：點信封 → 翻到背面 → 火漆印裂開、封口掀起 → 信紙抽出來。動完發 done，畫面換成整張信紙。
import { onBeforeUnmount, ref } from 'vue'
import { useI18n } from '@/core/i18n'
import { platform } from '@/core/platform'
import type { Letter } from '../types'
import EnvelopeArt from './EnvelopeArt.vue'

defineProps<{ letter: Letter; from: string; to: string }>()
const emit = defineEmits<{ done: [] }>()
const { t } = useI18n()
const stage = ref<'front' | 'back' | 'open' | 'out'>('front')
const timers: ReturnType<typeof setTimeout>[] = []
const STEPS = [['back', 0], ['open', 900], ['out', 1550]] as const
function start(): void {
  if (stage.value !== 'front') return
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return emit('done')
  for (const [s, ms] of STEPS) timers.push(setTimeout(() => { stage.value = s; if (s === 'open') platform.vibrate(20) }, ms))
  timers.push(setTimeout(() => emit('done'), 2500))
}
onBeforeUnmount(() => timers.forEach(clearTimeout))
</script>

<template>
  <button type="button" class="scene" data-part="envelope" :data-stage="stage" :aria-label="t('letters.open', { name: from })" @click="start">
    <span class="card">
      <EnvelopeArt class="face" :from="from" :to="to" :writer="letter.from" :envelope="letter.envelope" :stamp="letter.stamp" :at="letter.writtenAt" />
      <span class="face back" :style="{ '--env': `var(--envelope-${letter.envelope})` }" aria-hidden="true">
        <i class="inside" /><i class="paper" :data-paper="letter.sheet.paper" /><i class="pocket" /><i class="flap" />
        <svg class="seal" viewBox="0 0 60 60"><path d="M30 3c6-1 9 4 14 6s11 3 11 10-1 9 1 14-1 11-7 13-7 7-13 9-10-2-16-3S9 48 7 42s2-9 0-15 0-11 6-14S23 4 30 3z" /><circle cx="30" cy="30" r="17" /><path class="heart" d="M30 39c-7-5-9-8-9-11.5a4.7 4.7 0 0 1 9-2 4.7 4.7 0 0 1 9 2c0 3.5-2 6.5-9 11.5z" /></svg>
      </span>
    </span>
    <span class="hint">{{ stage === 'front' ? t('letters.tapOpen') : '\u00a0' }}</span>
  </button>
</template>

<style scoped>
@layer features {
  .scene { width: min(100%, 420px); display: grid; gap: 34px; justify-items: center; perspective: 1400px; }
  .card { position: relative; display: block; width: 100%; aspect-ratio: 1.6; transform-style: preserve-3d; transition: transform 0.85s cubic-bezier(.5, .05, .2, 1); animation: float 4.5s ease-in-out infinite; }
  .scene:not([data-stage='front']) .card { transform: rotateY(180deg); animation: none; }
  .face { position: absolute; inset: 0; backface-visibility: hidden; }
  .back { display: block; container-type: inline-size; transform: rotateY(180deg); transform-style: preserve-3d; }
  .back > * { position: absolute; }
  .inside { inset: 0; border-radius: 4px; background: color-mix(in srgb, var(--env) 78%, rgb(var(--sheet-shade-rgb))); box-shadow: 0 12px 22px -14px rgb(var(--sheet-shade-rgb) / 0.6); }
  .paper { inset: 5% 4% 6%; border-radius: 3px; background: var(--sheet-plain); box-shadow: 0 0 5px rgb(var(--sheet-shade-rgb) / 0.3); transition: transform 0.9s cubic-bezier(.3, .1, .2, 1); }
  .paper[data-paper='night'] { background: var(--sheet-night); } .paper[data-paper='kraft'] { background: var(--sheet-kraft); } .paper[data-paper='aged'] { background: var(--sheet-aged); }
  [data-stage='out'] .paper { transform: translateY(-74%); }
  .pocket { inset: 0; border-radius: 4px; clip-path: polygon(0 0, 50% 58%, 100% 0, 100% 100%, 0 100%); background: linear-gradient(32deg, transparent 49.7%, rgb(var(--sheet-shade-rgb) / 0.14) 50%, transparent 52%) 0 100% / 50% 100% no-repeat, linear-gradient(-32deg, transparent 49.7%, rgb(var(--sheet-shade-rgb) / 0.14) 50%, transparent 52%) 100% 100% / 50% 100% no-repeat, var(--env); }
  .flap { inset: 0 0 38%; transform-origin: top; clip-path: polygon(0 0, 100% 0, 50% 100%); background: linear-gradient(rgb(var(--book-gloss-rgb) / 0.22), rgb(var(--sheet-shade-rgb) / 0.13)), var(--env); transition: transform 0.6s cubic-bezier(.4, 0, .3, 1); }
  .scene:is([data-stage='open'], [data-stage='out']) .flap { transform: rotateX(180deg); }
  [data-stage='out'] .flap { z-index: -1; }
  .seal { left: 50%; top: 58%; width: 17cqw; translate: -50% -50%; filter: drop-shadow(0 2px 3px rgb(var(--sheet-shade-rgb) / 0.5)); transition: opacity 0.3s, scale 0.3s; }
  .seal path { fill: rgb(var(--wax-rgb)); } .seal circle { fill: none; stroke: rgb(var(--sheet-shade-rgb) / 0.35); stroke-width: 2; } .seal .heart { fill: rgb(var(--sheet-shade-rgb) / 0.3); }
  .scene:is([data-stage='open'], [data-stage='out']) .seal { opacity: 0; scale: 1.25; }
  .hint { font-size: 14px; color: var(--text-soft); }
  @keyframes float { 50% { transform: translateY(-7px) rotate(-0.6deg); } }
  @media (prefers-reduced-motion: reduce) { .card { animation: none; } }
}
</style>
