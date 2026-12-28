<script setup lang="ts">
// 當天的天氣，點了開天氣 App。
import { useI18n } from '@/core/i18n'
import { featureRoute } from '@/core/feature'
import { Icon } from '@/ui'
import { useDayWeather } from '../composables/useDayWeather'

const props = defineProps<{ date: string; wanted: boolean }>()
const { t } = useI18n()
const weather = useDayWeather(props.date, props.wanted)
</script>

<template>
  <RouterLink v-if="weather === 'unset'" class="weather" data-part="day-weather" :to="featureRoute('weather', 'home', { pick: '1' })"><Icon name="cloud-sun" :size="15" />{{ t('calendar.day.setCity') }}</RouterLink>
  <RouterLink v-else-if="weather" class="weather" data-part="day-weather" :to="featureRoute('weather', 'home')"><Icon :name="weather.icon" :size="15" />{{ weather.text }}</RouterLink>
</template>

<style scoped>
@layer features {
  .weather { margin-block: -8px; min-height: 36px; display: flex; align-items: center; gap: 5px; color: inherit; text-decoration: none; opacity: 0.85; }
}
</style>
