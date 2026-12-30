<script setup lang="ts">
// 選信紙和紙膠帶：小張的樣子直接看得到。
import { useI18n } from '@/core/i18n'
import type { Paper, Tape } from '@/core/paper'

const paper = defineModel<Paper>('paper', { required: true })
const tape = defineModel<Tape>('tape', { required: true })
defineProps<{ papers: readonly Paper[]; tapes: readonly Tape[] }>()
const { t } = useI18n()
</script>

<template>
  <div class="pick" data-part="paper-pick">
    <h3>{{ t('common.paper.paper') }}</h3>
    <div class="row" role="radiogroup" :aria-label="t('common.paper.paper')">
      <button v-for="p in papers" :key="p" type="button" role="radio" class="card" :aria-checked="paper === p" @click="paper = p"><i :data-paper="p" /><span>{{ t(`common.paper.papers.${p}`) }}</span></button>
    </div>
    <h3>{{ t('common.paper.tape') }}</h3>
    <div class="row" role="radiogroup" :aria-label="t('common.paper.tape')">
      <button v-for="x in tapes" :key="x" type="button" role="radio" class="tape" :data-none="x === 'none' || undefined" :aria-checked="tape === x" :aria-label="t(`common.paper.tapes.${x}`)" @click="tape = x"><i :style="x === 'none' ? undefined : { background: `var(--tape-${x})` }" /></button>
    </div>
  </div>
</template>

<style scoped>
@layer components {
  .pick { display: grid; gap: 10px; }
  h3 { margin: 0; font-size: 14px; font-weight: 500; }
  h3:not(:first-child) { margin-top: 10px; }
  .row { display: flex; flex-wrap: wrap; gap: 8px; }
  .card { width: 58px; min-height: 78px; padding: 4px; display: grid; justify-items: center; gap: 5px; font-size: 11.5px; border-radius: 12px; }
  .card i { width: 42px; height: 50px; border-radius: 3px; box-shadow: 0 1px 4px rgb(var(--sheet-shade-rgb) / 0.35); background: var(--sheet-plain); }
  .card[aria-checked='true'], .tape[aria-checked='true'] { background: var(--accent-soft); box-shadow: inset 0 0 0 1.5px var(--accent); }
  .card [data-paper='lined'] { background: linear-gradient(transparent 7px, var(--sheet-rule) 0) 0 0 / 100% 8px, var(--sheet-lined); }
  .card [data-paper='grid'] { background: linear-gradient(var(--sheet-rule) 1px, transparent 0) 0 0 / 100% 7px, linear-gradient(90deg, var(--sheet-rule) 1px, transparent 0) 0 0 / 7px 100%, var(--sheet-grid); }
  .card [data-paper='dot'] { background: radial-gradient(circle, var(--sheet-rule) 1px, transparent 1.4px) 0 0 / 7px 7px, var(--sheet-dot); }
  .card [data-paper='kraft'] { background: var(--sheet-kraft); }
  .card [data-paper='aged'] { background: radial-gradient(ellipse, transparent 45%, rgb(var(--sheet-shade-rgb) / 0.2)), var(--sheet-aged); }
  .card [data-paper='night'] { background: var(--sheet-night); }
  .tape { width: 52px; height: 44px; display: grid; place-items: center; border-radius: 12px; }
  .tape i { width: 36px; height: 16px; rotate: -4deg; box-shadow: 0 1px 2px rgb(var(--sheet-shade-rgb) / 0.2); }
  [data-none] i { border: 1px dashed var(--ghost-border); box-shadow: none; background: linear-gradient(156deg, transparent 47%, var(--ghost-border) 48% 52%, transparent 53%); }
}
</style>
