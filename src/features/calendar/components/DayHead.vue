<script setup lang="ts">
// 計劃頁上面：日期和星期、完成了幾件、天氣和心情、進度箭頭、日記。
// 今天還沒選心情時，七張臉直接攤開；選好收成一張小臉，點了再展開。
import { computed, onBeforeUnmount, ref } from 'vue'
import { useI18n } from '@/core/i18n'
import { Icon, RollText } from '@/ui'
import { todayKey, toNum } from '../logic/dates'
import { festivalsAt } from '../logic/festivals'
import { lunarText } from '../logic/lunar'
import type { Mood } from '../types'
import ArrowLine from './ArrowLine.vue'
import DayWeather from './DayWeather.vue'
import MoodFace from './MoodFace.vue'
import MoodPicker from './MoodPicker.vue'

const props = defineProps<{ date: string; own: boolean; done: number; todo: number; mood?: Mood; note?: string }>()
const emit = defineEmits<{ mood: [Mood]; write: [] }>()
const { t, locale } = useI18n()
const isToday = props.date === todayKey()
const [year, month, day] = props.date.split('-').map(Number)
const weekdayIn = (lang: string): string => new Intl.DateTimeFormat(lang, { weekday: 'long' }).format(new Date(year, month - 1, day))
const when = computed(() => [weekdayIn(locale.value), lunarText(toNum(props.date)), ...festivalsAt(props.date).map((f) => t(`calendar.festivals.${f}`))].filter(Boolean).join(' · '))
const moodName = computed(() => t(props.mood ? `calendar.moods.${props.mood}` : 'calendar.day.noMood'))
const total = computed(() => props.done + props.todo)
const percent = computed(() => (total.value ? Math.round((props.done / total.value) * 100) : 0))

const choosing = ref(props.own && isToday && !props.mood)
let timer: ReturnType<typeof setTimeout> | undefined
function pick(mood: Mood): void {
  clearTimeout(timer)
  // 讓點的那張臉先彈完再收；點同一張是取消，就不收。
  if (mood !== props.mood) timer = setTimeout(() => { choosing.value = false }, 650)
  emit('mood', mood)
}
onBeforeUnmount(() => clearTimeout(timer))
</script>

<template>
  <header class="head">
    <div class="top">
      <div class="date">{{ year }} / {{ month }} / {{ day }}</div>
      <span class="serif wd" aria-hidden="true">{{ weekdayIn('en').toLowerCase() }}</span>
    </div>
    <div class="when">{{ when }}</div>
    <RollText class="sum" :text="t(isToday ? 'calendar.day.summaryToday' : 'calendar.day.summary', { done, todo })" />
    <div class="facts">
      <DayWeather :date="date" :wanted="own" :label="t(isToday ? 'calendar.day.weatherToday' : 'calendar.day.weather')" />
      <button type="button" class="fact" data-part="day-mood" :aria-expanded="choosing" :aria-label="t('calendar.day.pickMoodNow', { mood: moodName })" @click="choosing = !choosing">
        <span>{{ t(isToday ? 'calendar.day.moodToday' : 'calendar.day.mood') }}</span><MoodFace class="face" :mood="mood" /><b v-if="mood">{{ moodName }}</b>
      </button>
    </div>
    <div class="fold" :data-open="choosing" :inert="!choosing"><div class="in"><MoodPicker class="moods" :day="day" :mood="mood" @pick="pick" /></div></div>
    <div class="progress">
      <ArrowLine class="line" :done="done" :total="total" :label="t('calendar.day.progress', { done, total })" />
      <RollText class="percent" aria-hidden="true" :text="`${percent}%`" />
    </div>
    <component :is="own ? 'button' : 'p'" v-if="own || note" :type="own ? 'button' : undefined" class="note" data-part="day-note" @click="own && emit('write')">
      <span class="text" :data-state="note ? undefined : 'empty'">{{ note || t('calendar.note.placeholder') }}</span><Icon v-if="own" name="edit" :size="16" />
    </component>
  </header>
</template>

<style scoped>
@layer features {
  .head { padding: 10px 2px 0; display: flex; flex-direction: column; }
  .top { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; }
  .date { font-size: 29px; font-weight: var(--weight-light); line-height: 1.25; letter-spacing: 1px; font-variant-numeric: tabular-nums; white-space: nowrap; }
  .wd { font-size: 23px; line-height: 1; opacity: 0.9; }
  .when { margin-top: 2px; font-size: 12.5px; line-height: 1.5; color: var(--text-soft); }
  .sum { margin-top: 8px; font-size: 17px; font-weight: 600; line-height: 1.4; color: var(--accent); font-variant-numeric: tabular-nums; }
  .facts { margin-top: 4px; display: flex; flex-wrap: wrap; justify-content: space-between; gap: 0 20px; }
  .fact { min-height: 44px; display: flex; align-items: center; gap: 8px; font-size: 13.5px; color: inherit; }
  .fact b { font-weight: var(--weight-regular); }
  .face { color: var(--accent); }
  .fold { display: grid; grid-template-rows: 0fr; opacity: 0; visibility: hidden; transition: grid-template-rows 0.38s cubic-bezier(0.3, 0.9, 0.3, 1), opacity 0.25s, visibility 0s 0.38s; }
  .fold[data-open='true'] { grid-template-rows: 1fr; opacity: 1; visibility: visible; transition-delay: 0s; }
  .in { min-height: 0; overflow: hidden; }
  .moods { margin: 4px 0 8px; }
  .progress { display: flex; align-items: center; gap: 12px; }
  .line { flex: 1; }
  .percent { min-width: 30px; font-size: 12px; text-align: end; font-variant-numeric: tabular-nums; color: var(--text-soft); }
  .note {
    margin-top: 10px; min-height: 42px; padding: 8px 14px; display: flex; align-items: center; gap: 10px; text-align: start; color: inherit;
    border: 1px solid rgb(var(--ink-rgb) / 0.14); border-radius: 16px; background: rgb(var(--ink-rgb) / 0.05);
  }
  .text { flex: 1; min-width: 0; font-family: var(--font-serif); font-style: italic; font-size: 14px; line-height: 1.6; white-space: pre-line; overflow-wrap: anywhere; }
  .text[data-state='empty'] { color: var(--text-soft); }
  @media (prefers-reduced-motion: reduce) { .fold { transition: none; } }
}
</style>
