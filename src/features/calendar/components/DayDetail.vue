<script setup lang="ts">
// 月檢視下方：選中那天的心情、日記一句話、待辦。
import { computed } from 'vue'
import { currentLocale, useI18n } from '@/core/i18n'
import { featureRoute } from '@/core/feature'
import { Icon } from '@/ui'
import MoodCell from './MoodCell.vue'
import PeriodBar from './PeriodBar.vue'
import type { Body } from '../logic/body'
import { bodyText } from '../logic/bodyText'
import type { CycleStatus } from '../logic/cycle'
import { dateKey, toNum } from '../logic/dates'
import { festivalsAt } from '../logic/festivals'
import { hoursOf } from '../logic/hours'
import { lunarText } from '../logic/lunar'
import type { DayRecord, Owner, PeriodChange } from '../types'

const props = defineProps<{ record: DayRecord; year: number; month: number; owner?: Owner; isToday: boolean; isFuture: boolean; status?: CycleStatus }>()
defineEmits<{ period: [PeriodChange]; body: [Body]; cycle: [] }>()
const { t } = useI18n()
const self = computed(() => props.owner?.kind !== 'char')
const name = computed(() => props.owner?.name ?? '')
const weekday = computed(() => {
  const date = new Date(props.year, props.month - 1, props.record.day)
  return currentLocale() === 'en' ? new Intl.DateTimeFormat('en', { weekday: 'short' }).format(date) : t(`calendar.weekdays.${date.getDay()}`)
})
const title = computed(() => (props.isToday ? `${t('calendar.month.today')} · ` : '') + t('calendar.month.dayTitle', { month: props.month, day: props.record.day, weekday: weekday.value }))
const planDate = computed(() => dateKey(props.year, props.month, props.record.day))
const meta = computed(() => {
  const r = props.record
  const mood = r.mood ? t(self.value ? 'calendar.month.moodSelf' : 'calendar.month.moodChar', { mood: t(`calendar.moods.${r.mood}`), name: name.value })
    : t('calendar.month.noMood')
  return [mood, self.value && r.phase !== 'none' && t(`calendar.phases.${r.phase}`)].filter(Boolean).join(' · ')
})
/** 農曆和節日 */
const special = computed(() => [lunarText(toNum(planDate.value)), ...festivalsAt(planDate.value).map((f) => t(`calendar.festivals.${f}`))].filter(Boolean).join(' · '))
const body = computed(() => (self.value && props.record.body ? bodyText(props.record.body) : ''))
const note = computed(() => props.record.note ?? t('calendar.month.noNote'))
</script>

<template>
  <div class="head">
    <MoodCell as="span" class="cell" :day="record.day" :mood="record.mood" :phase="self ? record.phase : 'none'" :is-today="isToday" label="" />
    <div class="text"><span class="title">{{ title }}</span><span v-if="special" class="meta">{{ special }}</span><span class="meta">{{ meta }}</span></div>
    <RouterLink class="plan" :to="featureRoute('calendar', 'day', { date: planDate, owner: owner?.id ?? 'me' })">
      {{ t('calendar.month.plan') }}<Icon name="forward" :size="14" />
    </RouterLink>
  </div>
  <PeriodBar v-if="self" :record="record" :is-future="isFuture" :status="status" :day="`${month}/${record.day}`" @change="$emit('period', $event)" @body="$emit('body', $event)" @open="$emit('cycle')" />
  <p v-if="body" class="body" data-part="day-body">{{ body }}</p>
  <p class="note">{{ note }}</p>
  <ul class="tasks">
    <li v-for="k in record.tasks" :key="k.id" class="task" :data-state="k.done ? 'done' : isFuture || isToday || k.repeat ? 'todo' : 'late'">
      <i class="dot" aria-hidden="true" /><span class="name">{{ k.name }}</span><span v-if="k.time" class="time">{{ hoursOf(k) }}</span>
    </li>
    <li v-if="!record.tasks.length" class="task empty">{{ t('calendar.month.noTasks') }}</li>
  </ul>
</template>

<style scoped>
@layer features {
  .head { display: flex; align-items: center; gap: 12px; }
  .cell { width: 41px; flex: none; }
  .text { flex: 1; min-width: 0; display: flex; flex-direction: column; }
  .title { font-size: 15px; font-weight: var(--weight-regular); line-height: 1.4; }
  .body { margin-top: 8px; font-size: 12.5px; line-height: 1.5; }
  .meta { font-size: 11.5px; line-height: 1.5; opacity: 0.8; }
  .plan {
    height: 34px; padding: 0 12px 0 14px; border-radius: 17px; flex: none; display: flex; align-items: center; gap: 4px;
    background: var(--pill-bg); color: var(--pill-text); text-shadow: none; font-size: 12.5px; font-weight: var(--weight-regular); text-decoration: none;
  }
  .note {
    margin-top: 8px; padding: 8px 12px; border-radius: 16px; background: rgb(var(--ink-rgb) / 0.07); border: 1px solid rgb(var(--ink-rgb) / 0.18);
    font-family: var(--font-serif); font-style: italic; font-size: 13.5px; line-height: 1.5; white-space: pre-line; overflow-wrap: anywhere;
  }
  .tasks { margin-top: 6px; display: flex; flex-direction: column; gap: 2px; }
  .task { min-height: 28px; display: flex; align-items: center; gap: 10px; font-size: 13px; }
  .name { flex: 1; min-width: 0; overflow-wrap: anywhere; }
  .time { flex: none; opacity: 0.75; font-variant-numeric: tabular-nums; }
  .dot { width: 12px; height: 12px; flex: none; border-radius: 50%; border: 1.5px solid rgb(var(--ink-rgb) / 0.8); }
  .task[data-state='done'] .dot { background: var(--accent); border-color: var(--accent); box-shadow: 0 0 6px rgb(var(--rose-soft-rgb) / 0.8); }
  .task[data-state='done'] .name { opacity: 0.75; text-decoration: line-through; }
  .task[data-state='late'] .dot { border-color: rgb(var(--lemon-rgb)); box-shadow: 0 0 6px rgb(var(--lemon-rgb) / 0.6); }
  .empty { opacity: 0.7; }
}
</style>
