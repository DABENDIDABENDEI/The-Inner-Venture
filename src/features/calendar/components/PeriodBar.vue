<script setup lang="ts">
// 選中那天的經期：標記、取消、設成最後一天、記錄身體狀況；最後是目前狀態，點了看週期。
import { ref } from 'vue'
import { useI18n } from '@/core/i18n'
import type { Body } from '../logic/body'
import type { CycleStatus } from '../logic/cycle'
import { statusText } from '../logic/statusText'
import type { DayRecord, PeriodChange } from '../types'
import BodySheet from './BodySheet.vue'

defineProps<{ record: DayRecord; isFuture: boolean; status?: CycleStatus; day: string }>()
const emit = defineEmits<{ change: [PeriodChange]; body: [Body]; open: [] }>()
const { t } = useI18n()
const writing = ref(false)
</script>

<template>
  <div class="bar" data-part="period-bar">
    <template v-if="!isFuture">
      <button type="button" class="period" :aria-pressed="record.phase === 'period'" :data-state="record.phase === 'period' ? 'on' : 'off'" @click="emit('change', record.phase === 'period' ? 'off' : 'on')">
        <i class="drop" aria-hidden="true" />{{ t(record.phase === 'period' ? 'calendar.month.unmarkPeriod' : 'calendar.month.markPeriod') }}
      </button>
      <button v-if="record.canEnd" type="button" class="period" @click="emit('change', 'last')">{{ t('calendar.month.endPeriod') }}</button>
      <button type="button" class="period status" aria-haspopup="dialog" data-role="body" @click="writing = true">{{ t('calendar.body.title') }}</button>
    </template>
    <button v-if="status" type="button" class="period status" aria-haspopup="dialog" @click="emit('open')">{{ status.kind === 'empty' ? t('calendar.cycle.title') : statusText(status) }}</button>
  </div>
  <BodySheet v-model:open="writing" :body="record.body" :bleeding="record.phase === 'period'" :day="day" @save="emit('body', $event)" />
</template>

<style scoped>
@layer features {
  .bar { margin-top: 8px; display: flex; flex-wrap: wrap; gap: 6px; }
  .period {
    min-height: 32px; padding: 0 12px; border-radius: 16px; display: inline-flex; align-items: center; gap: 6px;
    border: 1px solid rgb(var(--rose-soft-rgb) / 0.75); background: rgb(var(--rose-rgb) / 0.14); font-size: 12px; color: inherit;
  }
  .period[data-state='on'] { background: rgb(var(--rose-rgb) / 0.38); }
  .status { background: transparent; }
  .drop { width: 8px; height: 8px; border-radius: 50%; background: rgb(var(--rose-rgb)); box-shadow: 0 0 6px rgb(var(--rose-rgb) / 0.9); }
}
</style>
