<script setup lang="ts">
// 月檢視下方：選中那天的心情、日記一句話、待辦。
import { computed } from 'vue'
import { useI18n } from '@/core/i18n'
import { featureRoute } from '@/core/feature'
import { Icon } from '@/ui'
import MoodCell from './MoodCell.vue'
import type { DayRecord, Owner } from '../types'

const props = defineProps<{ record: DayRecord; year: number; month: number; owner?: Owner; isToday: boolean; isFuture: boolean }>()
defineEmits<{ 'toggle-period': [] }>()
const { t } = useI18n()
const self = computed(() => props.owner?.kind !== 'char')
const name = computed(() => props.owner?.name ?? '')
const weekday = computed(() => t(`calendar.weekdays.${new Date(props.year, props.month - 1, props.record.day).getDay()}`))
const title = computed(() => (props.isToday ? `${t('calendar.month.today')} · ` : '') + t('calendar.month.dayTitle', { month: props.month, day: props.record.day, weekday: weekday.value }))
const meta = computed(() => {
  const r = props.record
  const mood = r.mood ? t(self.value ? 'calendar.month.moodSelf' : 'calendar.month.moodChar', { mood: t(`calendar.moods.${r.mood}`), name: name.value })
    : t(props.isFuture ? 'calendar.month.notYet' : 'calendar.month.noMood')
  return self.value && r.phase !== 'none' ? `${mood} · ${t(`calendar.phases.${r.phase}`)}` : mood
})
const note = computed(() => props.record.note
  ?? (props.isFuture ? t('calendar.month.noteFuture') : self.value ? t('calendar.month.noteSelfEmpty') : t('calendar.month.noteCharEmpty', { name: name.value })))
const planDate = computed(() => `${props.year}-${props.month}-${props.record.day}`)
</script>

<template>
  <div class="head">
    <MoodCell as="span" class="cell" :day="record.day" :mood="record.mood" :phase="self ? record.phase : 'none'" :is-today="isToday" label="" />
    <div class="text"><span class="title">{{ title }}</span><span class="meta">{{ meta }}</span></div>
    <RouterLink class="plan" :to="featureRoute('calendar', 'day', { date: planDate, owner: owner?.id ?? 'me' })">
      {{ t('calendar.month.todayPlan') }}<Icon name="forward" :size="14" />
    </RouterLink>
  </div>
  <button
    v-if="self && !isFuture" type="button" class="period" :aria-pressed="record.phase === 'period'"
    :data-state="record.phase === 'period' ? 'on' : 'off'" @click="$emit('toggle-period')"
  >
    <i class="drop" aria-hidden="true" />{{ t(record.phase === 'period' ? 'calendar.month.unmarkPeriod' : 'calendar.month.markPeriod') }}
  </button>
  <p class="note">{{ note }}</p>
  <ul class="tasks">
    <li v-for="k in record.tasks" :key="k.id" class="task" :data-state="k.done ? 'done' : isFuture || isToday ? 'todo' : 'late'">
      <i class="dot" aria-hidden="true" /><span class="name">{{ k.name }}</span><span class="dur">{{ k.duration }}</span>
    </li>
    <li v-if="!record.tasks.length" class="task empty">{{ t(isFuture ? 'calendar.month.noTasksFuture' : 'calendar.month.noTasks') }}</li>
  </ul>
</template>

<style scoped>
@layer features {
  .head { display: flex; align-items: center; gap: 12px; }
  .cell { width: 41px; flex: none; }
  .text { flex: 1; min-width: 0; display: flex; flex-direction: column; }
  .title { font-size: 15px; font-weight: var(--weight-regular); line-height: 1.4; }
  .meta { font-size: 11.5px; line-height: 1.5; opacity: 0.8; }
  .plan {
    height: 34px; padding: 0 12px 0 14px; border-radius: 17px; flex: none; display: flex; align-items: center; gap: 4px;
    background: var(--pill-bg); color: var(--pill-text); text-shadow: none; font-size: 12.5px; font-weight: var(--weight-regular); text-decoration: none;
  }
  .period {
    margin-top: 8px; height: 28px; padding: 0 12px 0 10px; border-radius: 14px; display: inline-flex; align-items: center; gap: 6px;
    border: 1px solid rgb(var(--rose-soft-rgb) / 0.75); background: rgb(var(--rose-rgb) / 0.14); font-size: 12px;
  }
  .period[data-state='on'] { background: rgb(var(--rose-rgb) / 0.38); }
  .drop { width: 8px; height: 8px; border-radius: 50%; background: rgb(var(--rose-rgb)); box-shadow: 0 0 6px rgb(var(--rose-rgb) / 0.9); }
  .note {
    margin-top: 8px; padding: 8px 12px; border-radius: 16px; background: rgb(var(--ink-rgb) / 0.07); border: 1px solid rgb(var(--ink-rgb) / 0.18);
    font-family: var(--font-serif); font-style: italic; font-size: 13.5px; line-height: 1.5;
  }
  .tasks { margin-top: 6px; display: flex; flex-direction: column; gap: 2px; }
  .task { min-height: 28px; display: flex; align-items: center; gap: 10px; font-size: 13px; }
  .name { flex: 1; }
  .dur { opacity: 0.75; }
  .dot { width: 12px; height: 12px; flex: none; border-radius: 50%; border: 1.5px solid rgb(var(--ink-rgb) / 0.8); }
  .task[data-state='done'] .dot { background: var(--accent); border-color: var(--accent); box-shadow: 0 0 6px rgb(var(--rose-soft-rgb) / 0.8); }
  .task[data-state='done'] .name { opacity: 0.75; text-decoration: line-through; }
  .task[data-state='late'] .dot { border-color: rgb(var(--lemon-rgb)); box-shadow: 0 0 6px rgb(var(--lemon-rgb) / 0.6); }
  .empty { opacity: 0.7; }
}
</style>
