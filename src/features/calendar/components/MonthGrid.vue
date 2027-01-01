<script setup lang="ts">
import { computed } from 'vue'
import { useI18n, joined } from '@/core/i18n'
import MoodCell from './MoodCell.vue'
import type { MonthCell } from '../logic/monthCells'
import type { Owner } from '../types'

const props = defineProps<{ cells: MonthCell[]; month: number; owner?: Owner }>()
const selected = defineModel<number>('selected', { required: true })
const { t } = useI18n()
const self = computed(() => props.owner?.kind !== 'char')
const PHASES = ['period', 'luteal', 'fertile', 'ovu', 'predict'] as const

type DayCell = Extract<MonthCell, { kind: 'day' }>
/** 還沒做完的。重複的過了那天就不再提。 */
const leftOf = (c: DayCell): number => c.record.tasks.filter((k) => !k.done && !(k.repeat && !c.isFuture && !c.isToday)).length

function label(c: DayCell): string {
  const r = c.record
  const parts = [t('calendar.month.cellAria', { month: props.month, day: r.day }), ...c.festivals.map((f) => t(`calendar.festivals.${f}`))]
  parts.push(r.mood ? t(`calendar.moods.${r.mood}`) : t('calendar.month.unrecorded'))
  if (self.value && r.phase !== 'none') parts.push(t(`calendar.phases.${r.phase}`))
  const left = leftOf(c)
  if (left) parts.push(t('calendar.month.todoCount', { n: left }))
  if (c.isToday) parts.push(t('calendar.month.today'))
  return joined(parts, 'comma')
}
</script>

<template>
  <div class="head" aria-hidden="true">
    <span v-for="i in 7" :key="i">{{ t(`calendar.weekdays.${i - 1}`) }}</span>
  </div>
  <div class="grid">
    <template v-for="c in cells" :key="c.key">
      <span v-if="c.kind === 'blank'" />
      <MoodCell
        v-else :day="c.record.day" :mood="c.record.mood" :phase="self ? c.record.phase : 'none'"
        :is-today="c.isToday" :is-future="c.isFuture" :selected="selected === c.record.day"
        :dots="leftOf(c)" :late="!c.isFuture && !c.isToday" :festival="!!c.festivals.length"
        :label="label(c)" @click="selected = c.record.day"
      />
    </template>
  </div>
  <div class="legend">
    <template v-if="self">
      <span v-for="p in PHASES" :key="p" class="item"><i class="sw" :data-phase="p" />{{ t(`calendar.phases.${p}`) }}</span>
    </template>
    <span v-else class="item"><i class="sw" />{{ t('calendar.month.legendChar', { name: owner?.name }) }}</span>
    <span class="item"><i class="dot" />{{ t('calendar.month.legendTodo') }}</span>
    <span class="item"><i class="dot late" />{{ t('calendar.month.legendLate') }}</span>
    <span class="item"><i class="dot festival" />{{ t('calendar.month.legendFestival') }}</span>
  </div>
</template>

<style scoped>
@layer features {
  .head, .grid { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 5px; }
  .head { font-size: 11px; line-height: 1.5; text-align: center; opacity: 0.7; }
  /* 格子高度跟著螢幕高度：矮的手機也能一屏放下整個月和下面的當日卡片。 */
  .grid { margin-top: 4px; --cell-h: clamp(34px, 6.4cqh - 4px, 48px); }
  .legend { margin-top: 8px; display: flex; flex-wrap: wrap; justify-content: center; gap: 3px 10px; font-size: 10.5px; line-height: 1.4; opacity: 0.9; }
  .item { display: flex; align-items: center; gap: 4px; }
  .sw { width: 9px; height: 9px; border-radius: 3px; background: rgb(var(--ink-rgb) / 0.12); border: 1px solid rgb(var(--ink-rgb) / 0.4); }
  .sw[data-phase='period'] { background: rgb(var(--rose-rgb) / 0.34); border-color: rgb(var(--rose-soft-rgb) / 0.75); }
  .sw[data-phase='predict'] { background: rgb(var(--rose-rgb) / 0.1); border: 1px dashed rgb(var(--rose-soft-rgb) / 0.75); }
  .sw[data-phase='fertile'] { background: rgb(var(--mint-rgb) / 0.26); border-color: rgb(var(--mint-rgb) / 0.6); }
  .sw[data-phase='ovu'] { background: rgb(var(--lemon-rgb) / 0.42); border-color: rgb(var(--lemon-rgb) / 0.9); }
  .sw[data-phase='luteal'] { background: rgb(var(--lilac-rgb) / 0.24); border-color: rgb(var(--lilac-rgb) / 0.5); }
  .dot { width: 6px; height: 6px; margin: 2px; border-radius: 50%; background: rgb(var(--rose-rgb)); box-shadow: 0 0 5px rgb(var(--rose-rgb) / 0.9); }
  .dot.festival { background: rgb(var(--mint-rgb)); box-shadow: 0 0 5px rgb(var(--mint-rgb) / 0.9); }
  .dot.late { background: rgb(var(--lemon-rgb)); box-shadow: 0 0 5px rgb(var(--lemon-rgb) / 0.9); }
}
</style>
