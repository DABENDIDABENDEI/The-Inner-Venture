<script setup lang="ts">
// 接下來 24 小時：左右滑。
import { useI18n } from '@/core/i18n'
import { Icon } from '@/ui'
import { skyIcon } from '../logic/sky'
import { clockOf, deg, percent } from '../logic/time'
import type { HourWeather } from '../types'

defineProps<{ hours: HourWeather[] }>()
const { t } = useI18n()
</script>

<template>
  <ul class="hours" data-swipeable data-gesture-lock tabindex="0" :aria-label="t('weather.hourly')">
    <li v-for="(h, i) in hours" :key="h.time" class="hour" :aria-label="`${clockOf(h.time)} ${t(`weather.sky.${h.sky}`)} ${deg(h.temp)}`">
      <span class="time">{{ i ? clockOf(h.time) : t('weather.now') }}</span>
      <Icon :name="skyIcon(h.sky, h.day)" :size="22" />
      <span class="rain">{{ percent(h.rain) }}</span>
      <span class="temp">{{ deg(h.temp) }}</span>
    </li>
  </ul>
</template>

<style scoped>
@layer features {
  .hours { margin: 0 -16px; padding: 0 16px; display: flex; gap: 4px; overflow-x: auto; scrollbar-width: none; overscroll-behavior-x: contain; list-style: none; }
  .hours::-webkit-scrollbar { display: none; }
  .hour { width: 52px; flex: none; display: flex; flex-direction: column; align-items: center; gap: 4px; }
  .time { font-size: 11.5px; opacity: 0.8; }
  .rain { height: 14px; font-size: 10.5px; line-height: 14px; color: var(--accent); }
  .temp { font-size: 15px; font-variant-numeric: tabular-nums; }
}
</style>
