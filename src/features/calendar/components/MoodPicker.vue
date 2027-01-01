<script setup lang="ts">
// 七張心情臉，直接點。數字是那天的日期，剛好當鼻子。點的那張會濺開小點。
import { useI18n } from '@/core/i18n'
import { burst } from '@/ui'
import MoodCell from './MoodCell.vue'
import { MOOD_ORDER } from '../logic/moodFaces'
import type { Mood } from '../types'

const props = defineProps<{ day: number; mood?: Mood }>()
const emit = defineEmits<{ pick: [Mood] }>()
const { t } = useI18n()
function pick(m: Mood, e: MouseEvent): void {
  if (m !== props.mood) burst(e.currentTarget as Element, { count: 10, reach: 40 })
  emit('pick', m)
}
</script>

<template>
  <div class="picker">
    <div role="radiogroup" :aria-label="t('calendar.day.pickMood')" class="row">
      <MoodCell
        v-for="m in MOOD_ORDER" :key="m" class="one" role="radio" :aria-checked="mood === m" :day="day" :mood="m" phase="none"
        :selected="mood === m" :label="t(`calendar.moods.${m}`)" @click="pick(m, $event)"
      />
    </div>
    <div class="names" aria-hidden="true"><span v-for="m in MOOD_ORDER" :key="m">{{ t(`calendar.moods.${m}`) }}</span></div>
  </div>
</template>

<style scoped>
@layer features {
  .picker { padding: 12px 12px 8px; border: 1px solid var(--glass-border); border-radius: 20px; background: var(--panel-bg); }
  .row, .names { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 6px; }
  .names { margin: 4px -4px 0; gap: 0; letter-spacing: 0; white-space: nowrap; font-size: 10.5px; line-height: 1.5; text-align: center; color: var(--text-soft); }
  .one { transition: transform 0.3s cubic-bezier(0.3, 1.6, 0.5, 1); }
  .one:active { transform: scale(0.88); }
  .one[aria-checked='true'] { transform: translateY(-2px); }
  @media (prefers-reduced-motion: reduce) { .one { transition: none; } }
}
</style>
