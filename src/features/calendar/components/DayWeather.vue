<script setup lang="ts">
// 當天的天氣，點了開天氣 App。
import { useI18n } from '@/core/i18n'
import { featureRoute } from '@/core/feature'
import { Icon } from '@/ui'
import { useDayWeather } from '../composables/useDayWeather'

const props = defineProps<{ date: string; wanted: boolean; label: string }>()
const { t } = useI18n()
const weather = useDayWeather(props.date, props.wanted)
</script>

<template>
  <RouterLink v-if="weather === 'unset'" class="weather" data-part="day-weather" :to="featureRoute('weather', 'home', { pick: '1' })"><span>{{ label }}</span><Icon name="cloud-sun" :size="21" />{{ t('calendar.day.setCity') }}</RouterLink>
  <RouterLink v-else-if="weather" class="weather" data-part="day-weather" :to="featureRoute('weather', 'home')"><span>{{ label }}</span><Icon :name="weather.icon" :size="21" />{{ weather.text }}</RouterLink>
</template>

<style scoped>
@layer features {
  .weather { min-height: 44px; display: flex; align-items: center; gap: 8px; font-size: 13.5px; color: inherit; text-decoration: none; }
  .weather :deep(svg) { flex: none; color: var(--accent); }
  @media (prefers-reduced-motion: no-preference) {
    .weather :deep(svg) { animation: drift 5s ease-in-out infinite alternate; }
    @keyframes drift { from { translate: -1.5px 0.5px; } to { translate: 2px -1.5px; } }
  }
}
</style>
