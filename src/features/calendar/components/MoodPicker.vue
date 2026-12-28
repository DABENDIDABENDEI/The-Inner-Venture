<script setup lang="ts">
import { useI18n } from '@/core/i18n'
import MoodCell from './MoodCell.vue'
import { MOOD_ORDER } from '../logic/moodFaces'
import type { Mood } from '../types'

defineProps<{ day: number; mood?: Mood }>()
const emit = defineEmits<{ pick: [Mood] }>()
const { t } = useI18n()
</script>

<template>
  <div class="top">
    <span>{{ t('calendar.day.mood') }} · <b class="name">{{ mood ? t(`calendar.moods.${mood}`) : '—' }}</b></span>
    <slot />
  </div>
  <div role="radiogroup" :aria-label="t('calendar.day.pickMood')" class="row">
    <MoodCell
      v-for="m in MOOD_ORDER" :key="m" role="radio" :aria-checked="mood === m" :day="day" :mood="m" phase="none"
      :selected="mood === m" :label="t(`calendar.moods.${m}`)" @click="emit('pick', m)"
    />
  </div>
  <div class="names" aria-hidden="true"><span v-for="m in MOOD_ORDER" :key="m">{{ t(`calendar.moods.${m}`) }}</span></div>
</template>

<style scoped>
@layer features {
  .top { display: flex; align-items: center; justify-content: space-between; font-size: 12.5px; }
  .name { font-weight: var(--weight-regular); color: var(--accent); }
  .row, .names { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 6px; }
  .row { margin-top: 10px; }
  .names { margin-top: 4px; font-size: 10.5px; text-align: center; opacity: 0.8; }
}
</style>
