<script setup lang="ts">
// 選筆跡和墨水。上面有一行字，直接看寫出來的樣子。
import { useI18n } from '@/core/i18n'
import { HANDS, INKS, type Pen } from '@/core/paper'
import { useHand } from '../composables/useHand'
import BottomSheet from './BottomSheet.vue'
import PaperSheet from './PaperSheet.vue'

const open = defineModel<boolean>('open', { required: true })
const pen = defineModel<Pen>({ required: true })
const { t } = useI18n()
const ink = useHand(() => (open.value ? HANDS.map((h) => [h, t(`common.paper.hands.${h}`)]) : []))
</script>

<template>
  <BottomSheet v-model:open="open" :title="t('common.paper.pen')">
    <div class="pick" data-part="pen-pick">
      <PaperSheet class="try" :sheet="{ paper: 'lined', tape: 'none' }" :pen="pen">{{ t('common.paper.sample') }}</PaperSheet>
      <div class="hands" :data-ink="ink" role="radiogroup" :aria-label="t('common.paper.hand')">
        <button v-for="h in HANDS" :key="h" type="button" role="radio" :aria-checked="pen.hand === h" :style="{ fontFamily: `var(--hand-${h})` }" @click="pen = { ...pen, hand: h }">{{ t(`common.paper.hands.${h}`) }}</button>
      </div>
      <div class="inks" role="radiogroup" :aria-label="t('common.paper.ink')">
        <button v-for="i in INKS" :key="i" type="button" role="radio" :aria-checked="pen.ink === i" :aria-label="t(`common.paper.inks.${i}`)" @click="pen = { ...pen, ink: i }"><i :style="{ background: `var(--ink-${i})` }" /></button>
      </div>
    </div>
  </BottomSheet>
</template>

<style scoped>
@layer components {
  .pick { display: grid; gap: 18px; padding-bottom: 8px; }
  .try { padding-block: 30px 6px; }
  .hands { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; }
  .hands button { min-height: 56px; font-size: 19px; border: 1px solid var(--ghost-border); border-radius: 16px; background: var(--ghost-bg); }
  .hands [aria-checked='true'] { border-color: var(--accent); box-shadow: inset 0 0 0 1px var(--accent); }
  .inks { display: flex; flex-wrap: wrap; gap: 6px; }
  .inks button { width: 46px; height: 46px; display: grid; place-items: center; border-radius: 50%; }
  .inks i { width: 28px; height: 28px; border-radius: 50%; box-shadow: 0 0 0 1px var(--hairline); }
  .inks [aria-checked='true'] { box-shadow: inset 0 0 0 2px var(--accent); }
}
</style>
