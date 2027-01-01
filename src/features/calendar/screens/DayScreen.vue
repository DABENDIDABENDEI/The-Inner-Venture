<script setup lang="ts">
import { computed, ref } from 'vue'
import { featureRoute, isUsable } from '@/core/feature'
import { useI18n } from '@/core/i18n'
import { AppScreen, AsyncBlock, GlassCard, SegmentTabs, ThemeFlipButton, EmptyState, GlassButton, Icon } from '@/ui'
import DayWeather from '../components/DayWeather.vue'
import MoodPicker from '../components/MoodPicker.vue'
import NoteCard from '../components/NoteCard.vue'
import TaskRow from '../components/TaskRow.vue'
import TaskSheet from '../components/TaskSheet.vue'
import { useDayPlan } from '../composables/useDayPlan'
import { todayKey, toNum } from '../logic/dates'
import { festivalsAt } from '../logic/festivals'
import { lunarText } from '../logic/lunar'
import type { Task } from '../types'

const { t } = useI18n()
const { plan, loading, error, reload, tab, done, todo, rows, setMood, setNote, toggle, save, remove, date, own, ymd } = useDayPlan()
const editing = ref(false)
const picked = ref<Task>()
function edit(task?: Task): void {
  picked.value = task
  editing.value = true
}
/** 今天自己的計劃，可以直接開始專注。 */
const canFocus = own && date === todayKey() && isUsable('pomodoro')
const total = computed(() => done.value.length + todo.value.length)
const percent = computed(() => (total.value ? Math.round((done.value.length / total.value) * 100) : 0))
const weekday = new Intl.DateTimeFormat('en', { weekday: 'long' }).format(new Date(ymd.y, ymd.m - 1, ymd.d)).toLowerCase()
const special = computed(() => [lunarText(toNum(date)), ...festivalsAt(date).map((f) => t(`calendar.festivals.${f}`))].filter(Boolean).join(' · '))
const tabs = computed(() => [
  { id: 'todo', label: t('calendar.day.todo'), count: todo.value.length },
  { id: 'done', label: t('calendar.day.done') },
])
</script>

<template>
  <AppScreen screen="calendar-day" feature="calendar" :title="t('calendar.day.title')">
    <template #end>
      <div class="actions">
        <GlassButton variant="round" :aria-label="t('calendar.day.add')" @click="edit()"><Icon name="plus" /></GlassButton>
        <ThemeFlipButton />
      </div>
    </template>
    <AsyncBlock :loading="loading && !plan" :error="error" @retry="reload">
      <div v-if="plan" class="stack">
        <div class="date-row">
          <div>
            <div class="date">{{ ymd.y }} / {{ ymd.m }} / {{ ymd.d }}</div>
            <div v-if="special" class="sum">{{ special }}</div>
            <div class="sum">{{ t('calendar.day.summary', { done: done.length, todo: todo.length }) }}</div>
          </div>
          <span class="serif wd">{{ weekday }}</span>
        </div>
        <GlassCard :aria-label="t('calendar.day.mood')" pad="14px 14px 12px">
          <MoodPicker :day="ymd.d" :mood="plan.mood" @pick="setMood"><DayWeather :date="date" :wanted="own" /></MoodPicker>
        </GlassCard>
        <NoteCard :note="plan.note" :editable="own" @save="setNote" />
        <div class="progress" role="img" :aria-label="t('calendar.day.progress', { done: done.length, total })">
          <div class="track"><div class="fill" :style="{ width: `${percent}%` }" /></div>
          <span>{{ percent }}%</span>
        </div>
        <SegmentTabs v-model="tab" :items="tabs" :label="t('calendar.day.tabs')" />
        <div class="list">
          <TaskRow v-for="k in rows" :key="k.id" :task="k" :focus-to="canFocus ? featureRoute('pomodoro', 'home', { plan: k.id }) : undefined" @toggle="toggle(k.id)" @edit="edit(k)" />
          <EmptyState v-if="!rows.length" :text="t(tab === 'done' ? 'calendar.day.noneDone' : 'calendar.day.empty')"><GlassButton v-if="tab === 'todo'" class="gap" variant="ghost" @click="edit()">{{ t('calendar.day.add') }}</GlassButton></EmptyState>
        </div>
      </div>
    </AsyncBlock>
    <TaskSheet v-model:open="editing" :task="picked" :date="date" @save="save" @remove="remove" />
  </AppScreen>
</template>

<style scoped>
@layer features {
  .actions { display: flex; align-items: center; gap: 8px; }
  .stack { display: flex; flex-direction: column; gap: 14px; padding-bottom: var(--space-4); }
  .date-row { display: flex; align-items: flex-end; justify-content: space-between; }
  .date { font-size: 22px; font-weight: var(--weight-light); letter-spacing: 1px; }
  .sum { font-size: 12px; opacity: 0.85; }
  .wd { font-size: 20px; opacity: 0.9; }
  .progress { display: flex; align-items: center; gap: 10px; font-size: 11px; }
  .track { flex: 1; height: 6px; border-radius: 3px; background: var(--track); overflow: hidden; }
  .fill { height: 100%; border-radius: 3px; background: var(--accent); box-shadow: 0 0 10px var(--accent); }
  .gap { margin-top: 12px; }
  .list { display: flex; flex-direction: column; gap: var(--space-3); }
}
</style>
