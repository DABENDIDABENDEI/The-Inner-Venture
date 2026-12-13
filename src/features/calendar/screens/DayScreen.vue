<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from '@/core/i18n'
import { AppScreen, AsyncBlock, GlassCard, SegmentTabs, ThemeFlipButton, EmptyState, GlassButton, Icon } from '@/ui'
import MoodPicker from '../components/MoodPicker.vue'
import TaskRow from '../components/TaskRow.vue'
import { useDayPlan } from '../composables/useDayPlan'

const { t } = useI18n()
const { plan, loading, error, reload, tab, done, todo, rows, setMood, toggle, ymd } = useDayPlan()
const total = computed(() => done.value.length + todo.value.length)
const percent = computed(() => (total.value ? Math.round((done.value.length / total.value) * 100) : 0))
const weekday = new Intl.DateTimeFormat('en', { weekday: 'long' }).format(new Date(ymd.y, ymd.m - 1, ymd.d)).toLowerCase()
const tabs = computed(() => [
  { id: 'todo', label: t('calendar.day.todo'), count: todo.value.length },
  { id: 'done', label: t('calendar.day.done') },
])
</script>

<template>
  <AppScreen screen="calendar-day" feature="calendar" :title="t('calendar.day.title')">
    <template #end><ThemeFlipButton /></template>
    <AsyncBlock :loading="loading && !plan" :error="error" @retry="reload">
      <div v-if="plan" class="stack">
        <div class="date-row">
          <div>
            <div class="date">{{ ymd.y }} / {{ ymd.m }} / {{ ymd.d }}</div>
            <div class="sum">{{ t('calendar.day.summary', { done: done.length, todo: todo.length }) }}</div>
          </div>
          <span class="serif wd">{{ weekday }}</span>
        </div>
        <GlassCard :aria-label="t('calendar.day.weather')" pad="14px 14px 12px">
          <MoodPicker :day="ymd.d" :mood="plan.mood" :weather="plan.weather" @pick="setMood" />
        </GlassCard>
        <div class="progress" role="img" :aria-label="t('calendar.day.progress', { done: done.length, total })">
          <div class="track"><div class="fill" :style="{ width: `${percent}%` }" /></div>
          <span>{{ percent }}%</span>
        </div>
        <SegmentTabs v-model="tab" :items="tabs" :label="t('calendar.day.tabs')" />
        <div class="list">
          <TaskRow v-for="k in rows" :key="k.id" :task="k" @toggle="toggle(k.id)" />
          <EmptyState v-if="!rows.length" :text="t('calendar.day.empty')" />
        </div>
      </div>
    </AsyncBlock>
    <template #bottom>
      <GlassButton class="fab" variant="pill" :aria-label="t('calendar.day.add')"><Icon name="plus" /></GlassButton>
    </template>
  </AppScreen>
</template>

<style scoped>
@layer features {
  .stack { display: flex; flex-direction: column; gap: 14px; padding-bottom: 80px; }
  .date-row { display: flex; align-items: flex-end; justify-content: space-between; }
  .date { font-size: 22px; font-weight: var(--weight-light); letter-spacing: 1px; }
  .sum { font-size: 12px; opacity: 0.85; }
  .wd { font-size: 20px; opacity: 0.9; }
  .progress { display: flex; align-items: center; gap: 10px; font-size: 11px; }
  .track { flex: 1; height: 6px; border-radius: 3px; background: var(--track); overflow: hidden; }
  .fill { height: 100%; border-radius: 3px; background: var(--accent); box-shadow: 0 0 10px var(--accent); transition: width 0.3s ease; }
  .list { display: flex; flex-direction: column; gap: 8px; }
  .fab { position: absolute; right: 22px; bottom: calc(22px + var(--safe-bottom)); width: 56px; height: 56px; padding: 0; }
}
</style>
