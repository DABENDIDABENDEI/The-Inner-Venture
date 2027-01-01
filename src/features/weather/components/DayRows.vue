<script setup lang="ts">
// 未來幾天：最低到最高的溫度畫成一條，和這幾天的整個範圍比。
import { computed } from 'vue'
import { useI18n } from '@/core/i18n'
import { Icon } from '@/ui'
import { skyIcon } from '../logic/sky'
import { deg, percent } from '../logic/time'
import type { DayWeather } from '../types'

const props = defineProps<{ days: DayWeather[] }>()
const { t, locale } = useI18n()
const low = computed(() => Math.min(...props.days.map((d) => d.min)))
const span = computed(() => Math.max(1, Math.max(...props.days.map((d) => d.max)) - low.value))
const weekday = computed(() => new Intl.DateTimeFormat(locale.value, { weekday: 'short', timeZone: 'UTC' }))
const nameOf = (d: DayWeather, i: number): string => (i ? weekday.value.format(new Date(`${d.date}T00:00Z`)) : t('weather.today'))
const bar = (d: DayWeather) => ({ left: `${((d.min - low.value) / span.value) * 100}%`, right: `${100 - ((d.max - low.value) / span.value) * 100}%` })
const short = (date: string): string => date.slice(5).split('-').map(Number).join('/')
</script>

<template>
  <ul class="days">
    <li v-for="(d, i) in days" :key="d.date" class="day" :data-date="d.date">
      <span class="when">{{ nameOf(d, i) }}<small>{{ short(d.date) }}</small></span>
      <span class="sky"><Icon :name="skyIcon(d.sky)" :size="20" /><span>{{ t(`weather.sky.${d.sky}`) }}</span></span>
      <span class="rain" :aria-label="d.rain ? t('weather.rainChance', { n: d.rain }) : undefined">{{ percent(d.rain) }}</span>
      <span class="t">{{ deg(d.min) }}</span>
      <span class="track" aria-hidden="true"><i :style="bar(d)" /></span>
      <span class="t">{{ deg(d.max) }}</span>
    </li>
  </ul>
</template>

<style scoped>
@layer features {
  .days { list-style: none; }
  .day { min-height: 44px; display: grid; grid-template-columns: 62px minmax(76px, 1fr) 34px 32px minmax(40px, 1.2fr) 32px; align-items: center; gap: 6px; font-size: 13.5px; }
  .day + .day { border-top: 1px solid var(--hairline); }
  .when { white-space: nowrap; }
  .when small { margin-left: 5px; font-size: 10.5px; opacity: 0.65; }
  .sky { min-width: 0; display: flex; align-items: center; gap: 7px; }
  .sky span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .rain { font-size: 11px; color: var(--accent); }
  .t { text-align: right; font-variant-numeric: tabular-nums; }
  .track { position: relative; height: 5px; border-radius: 3px; background: var(--track); }
  /* 窄螢幕：降雨機率放到天氣下面，右邊的溫度才放得下。 */
  @container phone (max-width: 430px) {
    .day { grid-template-columns: 56px minmax(0, 2.6fr) 27px minmax(0, 1fr) 28px; }
    .sky { grid-area: 1 / 2; }
    .rain { grid-area: 1 / 2; align-self: end; margin-left: 27px; line-height: 14px; }
    .rain:not(:empty) { margin-bottom: 4px; }
    .sky:has(+ .rain:not(:empty)) { align-self: start; padding-top: 4px; line-height: 20px; }
  }
  .track i { position: absolute; inset-block: 0; border-radius: 3px; background: var(--accent); }
}
</style>
