<script setup lang="ts">
// 經期週期：狀態、平均天數、接下來的預測和以前的記錄。
import { computed } from 'vue'
import { useI18n } from '@/core/i18n'
import { BottomSheet, RangeField, ToggleSwitch } from '@/ui'
import { useCycle } from '../composables/useCycle'
import { CYCLE_RANGE, LENGTH_RANGE } from '../logic/cycle'
import { toKey } from '../logic/dates'
import { rangeText, statusText } from '../logic/statusText'

const open = defineModel<boolean>('open', { required: true })
const emit = defineEmits<{ change: [] }>()
const { t } = useI18n()
const { report, auto, cycle, length } = useCycle(open, () => emit('change'))
const MAX = 12
const history = computed(() => report.value?.history.slice(0, MAX).map((r) => ({
  key: r.start, year: toKey(r.start).slice(0, 4), range: rangeText(r), days: t('calendar.cycle.days', { n: r.end - r.start + 1 }),
  gap: r.gap ? t('calendar.cycle.gap', { n: r.gap }) : '',
})) ?? [])
</script>

<template>
  <BottomSheet v-model:open="open" :title="t('calendar.cycle.title')">
    <div v-if="report" class="cycle" data-part="cycle-sheet">
      <p class="status">{{ statusText(report.status, true) }}</p>
      <dl class="nums">
        <div><dt>{{ t('calendar.cycle.average') }}</dt><dd>{{ t('calendar.cycle.days', { n: report.cycle }) }}</dd></div>
        <div><dt>{{ t('calendar.cycle.averageLength') }}</dt><dd>{{ t('calendar.cycle.days', { n: report.length }) }}</dd></div>
      </dl>
      <div class="auto"><span>{{ t('calendar.cycle.auto') }}</span><ToggleSwitch v-model="auto" :label="t('calendar.cycle.auto')" /></div>
      <template v-if="!auto">
        <RangeField v-model="cycle" :label="t('calendar.cycle.average')" :min="CYCLE_RANGE.min" :max="CYCLE_RANGE.max" :unit="t('calendar.cycle.unit')" />
        <RangeField v-model="length" :label="t('calendar.cycle.averageLength')" :min="LENGTH_RANGE.min" :max="LENGTH_RANGE.max" :unit="t('calendar.cycle.unit')" />
      </template>
      <template v-if="report.predicted.length">
        <h3>{{ t('calendar.cycle.upcoming') }}</h3>
        <ul class="chips"><li v-for="r in report.predicted" :key="r.start">{{ rangeText(r) }}</li></ul>
      </template>
      <h3>{{ t('calendar.cycle.history') }}</h3>
      <ul v-if="history.length">
        <li v-for="r in history" :key="r.key" class="row"><span><small>{{ r.year }}</small>{{ r.range }}</span><span>{{ r.days }}</span><span class="gap">{{ r.gap }}</span></li>
      </ul>
      <p v-else>{{ t('calendar.cycle.noHistory') }}</p>
      <p>{{ t('calendar.cycle.note') }}</p>
    </div>
  </BottomSheet>
</template>

<style scoped>
@layer features {
  .cycle { display: flex; flex-direction: column; gap: 12px; }
  .status { font-size: 20px; line-height: 1.4; color: var(--text); }
  p { font-size: 12px; line-height: 1.6; color: var(--text-soft); }
  h3 { margin-top: 4px; font-size: 12px; font-weight: var(--weight-regular); letter-spacing: 1px; opacity: 0.8; }
  ul { list-style: none; }
  .nums { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
  .nums > div { padding: 10px 14px; border-radius: 16px; background: var(--row-bg); border: 1px solid var(--row-border); }
  dt { font-size: 11.5px; opacity: 0.8; }
  dd { margin: 2px 0 0; font-size: 17px; }
  .auto { min-height: 44px; display: flex; align-items: center; justify-content: space-between; gap: 12px; font-size: 14px; }
  .chips { display: flex; flex-wrap: wrap; gap: 6px; }
  .chips li { padding: 6px 12px; border-radius: 14px; font-size: 12.5px; background: rgb(var(--rose-rgb) / 0.1); border: 1px dashed rgb(var(--rose-soft-rgb) / 0.75); }
  .row { min-height: 40px; display: grid; grid-template-columns: 1.4fr 0.7fr 1.2fr; align-items: center; gap: 8px; font-size: 13px; }
  .row + .row { border-top: 1px solid var(--hairline); }
  .row small { margin-right: 6px; font-size: 10.5px; opacity: 0.65; }
  .gap { text-align: right; font-size: 12px; opacity: 0.8; }
}
</style>
