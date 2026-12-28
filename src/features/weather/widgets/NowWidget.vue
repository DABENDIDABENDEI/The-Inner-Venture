<script setup lang="ts">
// 主畫面的天氣。預設 2x2：城市、溫度、天氣；4x2 多了接下來幾個小時；4x1 是一長條。還沒選城市時點了去選。
import { computed } from 'vue'
import { formatTime, useI18n } from '@/core/i18n'
import { featureRoute, type WidgetSize } from '@/core/feature'
import { GlassCard, Icon } from '@/ui'
import { useWeather } from '../composables/useWeather'
import { skyIcon } from '../logic/sky'
import { clockOf, deg } from '../logic/time'

defineProps<{ size?: WidgetSize }>()
const { t } = useI18n()
const { place, forecast, days, hours, stale, unset, failed } = useWeather()
const name = computed(() => (place.value ? place.value.name || t('weather.here') : ''))
const today = computed(() => days.value[0])
/** 今天的溫度；連不上、顯示的是舊的時改寫更新時間。 */
const range = computed(() => {
  if (stale.value && forecast.value) return t('weather.updated', { time: formatTime(new Date(forecast.value.at)) })
  return today.value ? `${Math.round(today.value.min)}–${deg(today.value.max)}` : ''
})
/** 每三小時一格，從下一個開始。 */
const next = computed(() => hours.value.filter((_, i) => i % 3 === 1).slice(0, 5))
</script>

<template>
  <RouterLink :to="featureRoute('weather', 'home', unset ? { pick: '1' } : {})" class="link">
    <GlassCard class="w" :data-size="size ?? '2x2'" pad="14px 16px" radius="card" :aria-label="t('weather.widget.label')">
      <template v-if="forecast">
        <div class="top"><span class="name" data-part="widget-label">{{ name }}</span><Icon class="big" :name="skyIcon(forecast.now.sky, forecast.now.day)" :size="28" :stroke-width="1.3" /></div>
        <span class="temp">{{ deg(forecast.now.temp) }}</span>
        <div class="foot"><span>{{ t(`weather.sky.${forecast.now.sky}`) }}</span><span>{{ range }}</span></div>
        <ul v-if="size === '4x2'" class="next">
          <li v-for="h in next" :key="h.time"><small>{{ clockOf(h.time) }}</small><Icon :name="skyIcon(h.sky, h.day)" :size="18" /><span>{{ deg(h.temp) }}</span></li>
        </ul>
      </template>
      <div v-else class="blank">
        <Icon name="cloud-sun" :size="30" :stroke-width="1.2" />
        <span v-if="unset">{{ t('weather.widget.set') }}</span>
        <span v-else-if="failed">{{ t(`weather.errors.${failed}`) }}</span>
      </div>
    </GlassCard>
  </RouterLink>
</template>

<style scoped>
@layer features {
  .link { display: block; color: inherit; text-decoration: none; }
  .w { height: var(--square-height, 168px); display: flex; flex-direction: column; }
  .top { display: flex; align-items: flex-start; justify-content: space-between; gap: 8px; }
  .name { min-width: 0; font-size: 14px; letter-spacing: 1px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .big { flex: none; }
  .temp { margin-block: auto; font-size: 50px; font-weight: var(--weight-thin); line-height: 1; text-shadow: var(--text-glow-soft); font-variant-numeric: tabular-nums; }
  .foot { display: flex; justify-content: space-between; gap: 8px; font-size: 12.5px; white-space: nowrap; }
  .blank { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px; text-align: center; font-size: 12.5px; line-height: 1.5; opacity: 0.85; }
  .next { margin-top: 10px; padding-top: 8px; border-top: 1px solid var(--hairline); display: flex; justify-content: space-between; list-style: none; }
  .next li { display: flex; flex-direction: column; align-items: center; gap: 2px; font-size: 12px; }
  .next small { font-size: 10px; opacity: 0.8; }
  /* 整排：溫度和城市並排，下面是接下來幾個小時。 */
  .w[data-size='4x2'] { display: grid; grid-template: 'temp top' auto 'temp foot' auto 'next next' 1fr / auto minmax(0, 1fr); column-gap: 16px; align-content: center; }
  .w[data-size='4x2'] .temp { grid-area: temp; margin: 0; align-self: center; }
  .w[data-size='4x2'] .top { grid-area: top; align-items: center; }
  .w[data-size='4x2'] .foot { grid-area: foot; justify-content: flex-start; }
  .w[data-size='4x2'] .next { grid-area: next; align-self: end; }
  .w[data-size='4x2']:has(.blank) { display: flex; }
  .w[data-size='4x1'] { height: auto; min-height: 68px; flex-direction: row; align-items: center; gap: 14px; }
  .w[data-size='4x1'] .temp { order: -1; margin: 0; font-size: 34px; }
  .w[data-size='4x1'] .top { flex: 1; min-width: 0; align-items: center; }
  .w[data-size='4x1'] .foot { flex-direction: column; align-items: flex-end; gap: 2px; font-size: 12px; }
  .w[data-size='4x1'] .blank { flex-direction: row; }
  @container desktop-pages (max-height: 645px) {
    .temp { font-size: 38px; }
    .big { width: 22px; height: 22px; }
    .foot { font-size: 11.5px; }
    .next { margin-top: 4px; padding-top: 4px; }
    .w[data-size='4x1'] .temp { font-size: 28px; }
  }
}
</style>
