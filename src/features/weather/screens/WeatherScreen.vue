<script setup lang="ts">
// 天氣：現在、逐小時、未來 10 天和詳細資訊。點城市名稱換城市。
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { formatTime, useI18n } from '@/core/i18n'
import { AppScreen, EmptyState, ErrorState, GlassButton, GlassCard, Icon, LoadingState, ThemeFlipButton, showToast } from '@/ui'
import CitySheet from '../components/CitySheet.vue'
import DayRows from '../components/DayRows.vue'
import DetailGrid from '../components/DetailGrid.vue'
import HourStrip from '../components/HourStrip.vue'
import { useWeather } from '../composables/useWeather'
import { skyIcon } from '../logic/sky'
import { deg } from '../logic/time'

const { t } = useI18n()
const { place, forecast, days, hours, stale, unset, loading, refreshing, failed, reload, refresh } = useWeather()
const picking = ref(useRoute().query.pick === '1')
const name = computed(() => (place.value ? place.value.name || t('weather.here') : ''))
const time = computed(() => (forecast.value ? formatTime(new Date(forecast.value.at)) : ''))
const today = computed(() => days.value[0])
// 畫面上還有舊的天氣時只提示一下，不要整頁換成錯誤。
watch(failed, (reason) => { if (reason && forecast.value) showToast(t(`weather.errors.${reason}`), 'error') })
</script>

<template>
  <AppScreen screen="weather" feature="weather" :title="t('weather.title')" back-to="/">
    <template #end>
      <div class="ends">
        <GlassButton v-if="forecast" variant="round" :disabled="refreshing" :aria-label="t('weather.refresh')" @click="refresh"><Icon name="refresh" :size="19" /></GlassButton>
        <ThemeFlipButton />
      </div>
    </template>
    <EmptyState v-if="unset" :text="t('weather.city.empty')"><GlassButton class="gap" @click="picking = true">{{ t('weather.city.pick') }}</GlassButton></EmptyState>
    <template v-else>
      <button v-if="place" type="button" class="city" :aria-label="t('weather.city.change', { name })" @click="picking = true">
        <Icon name="map-pin" :size="16" /><span>{{ name }}</span><Icon name="down" :size="14" />
      </button>
      <div v-if="forecast" class="split">
        <section class="now" data-part="weather-now">
          <Icon :name="skyIcon(forecast.now.sky, forecast.now.day)" :size="54" :stroke-width="1" />
          <span class="temp">{{ deg(forecast.now.temp) }}</span>
          <span class="sky">{{ t(`weather.sky.${forecast.now.sky}`) }}</span>
          <span v-if="today" class="range">{{ t('weather.range', { max: Math.round(today.max), min: Math.round(today.min) }) }}</span>
        </section>
        <GlassCard v-if="hours.length" class="hours" radius="card" pad="14px 16px 12px"><HourStrip :hours="hours" /></GlassCard>
        <GlassCard class="days" radius="card" pad="6px 16px" :aria-label="t('weather.daily')"><DayRows :days="days" /></GlassCard>
        <GlassCard class="details" radius="card" pad="16px" :aria-label="t('weather.details.label')"><DetailGrid :now="forecast.now" :today="today" /></GlassCard>
        <p class="foot">
          <span :role="stale ? 'status' : undefined">{{ t(stale ? 'weather.stale' : 'weather.updated', { time }) }}</span>
          <a href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer">{{ t('weather.source') }}</a>
        </p>
      </div>
      <ErrorState v-else-if="failed" :text="t(`weather.errors.${failed}`)" @retry="reload" />
      <LoadingState v-else-if="loading" />
    </template>
    <CitySheet v-model:open="picking" @pick="reload" />
  </AppScreen>
</template>

<style scoped>
@layer features {
  .ends { display: flex; align-items: center; gap: 8px; }
  .gap { margin-top: 12px; }
  .city { max-width: 100%; height: 44px; margin: 0 auto; padding: 0 14px; display: flex; align-items: center; gap: 6px; font-size: 17px; letter-spacing: 1px; color: inherit; }
  .city span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .split { display: flex; flex-direction: column; gap: 10px; padding-bottom: 8px; }
  .now { padding: 4px 0 12px; display: grid; grid-template-columns: auto auto; justify-content: center; align-items: center; column-gap: 16px; text-align: center; }
  .temp { font-size: 72px; font-weight: var(--weight-thin); line-height: 1.05; text-shadow: var(--text-glow-soft); font-variant-numeric: tabular-nums; }
  .sky, .range { grid-column: 1 / -1; }
  .sky { font-size: 16px; letter-spacing: 1px; }
  .range { margin-top: 2px; font-size: 12.5px; opacity: 0.8; }
  .foot { padding: 4px 4px 0; display: flex; flex-wrap: wrap; justify-content: space-between; gap: 2px 12px; font-size: 11.5px; line-height: 1.7; opacity: 0.75; }
  .foot a { color: inherit; }
  /* 電腦：左邊是現在和詳細資訊，右邊是預報。 */
  @container phone (min-width: 1000px) {
    .city { margin: 0; padding: 0 4px; }
    .split { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.4fr); grid-template-rows: auto auto 1fr auto; gap: 14px 20px; }
    .now { grid-area: 1 / 1 / 3 / 2; padding: 22px 0; }
    .details { grid-area: 3 / 1; align-self: start; }
    .hours { grid-area: 1 / 2; }
    .days { grid-area: 2 / 2 / 4 / 3; }
    .foot { grid-area: 4 / 1 / 5 / 3; }
  }
}
</style>
