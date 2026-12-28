<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from '@/core/i18n'
import { clockOf, deg } from '../logic/time'
import type { DayWeather, NowWeather } from '../types'

const props = defineProps<{ now: NowWeather; today?: DayWeather }>()
const { t } = useI18n()
const rows = computed(() => {
  const { now, today } = props
  return [
    ['feels', deg(now.feels)],
    ['humidity', `${Math.round(now.humidity)}%`],
    ['wind', t('weather.details.windValue', { n: Math.round(now.wind) })],
    ['uv', today?.uv === undefined ? '' : String(Math.round(today.uv))],
    ['sunrise', today?.sunrise ? clockOf(today.sunrise) : ''],
    ['sunset', today?.sunset ? clockOf(today.sunset) : ''],
  ].filter(([, v]) => v)
})
</script>

<template>
  <dl class="grid">
    <div v-for="[id, value] in rows" :key="id"><dt>{{ t(`weather.details.${id}`) }}</dt><dd>{{ value }}</dd></div>
  </dl>
</template>

<style scoped>
@layer features {
  .grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 14px 10px; }
  dt { font-size: 11.5px; opacity: 0.75; }
  dd { margin: 2px 0 0; font-size: 16px; font-variant-numeric: tabular-nums; }
}
</style>
