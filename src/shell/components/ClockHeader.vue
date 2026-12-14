<script setup lang="ts">
import { computed } from 'vue'
import { formatTime, formatMonthDayWeekday, useI18n } from '@/core/i18n'
import { resolvedTheme } from '@/core/theme'
import { useNow } from '../composables/useNow'

defineProps<{ size: 'big' | 'small' }>()
const now = useNow()
const { t } = useI18n()
const time = computed(() => formatTime(now.value))
const date = computed(() => formatMonthDayWeekday(now.value))
const tagline = computed(() => t(resolvedTheme.value === 'dark' ? 'shell.home.taglineNight' : 'shell.home.taglineDay'))
</script>

<template>
  <header v-if="size === 'big'" class="big">
    <div data-part="date-line" class="date">{{ date }}</div>
    <time data-part="clock" class="clock">{{ time }}</time>
    <div data-part="tagline" class="serif tagline">{{ tagline }}</div>
  </header>
  <header v-else class="small">
    <time data-part="clock" class="clock-sm">{{ time }}</time>
  </header>
</template>

<style scoped>
@layer components {
  .big { text-align: center; }
  .date { font-size: 13px; line-height: 1.5; letter-spacing: 2px; }
  .clock { display: block; margin-top: 2px; font-size: 72px; font-weight: var(--weight-thin); line-height: 1.05; letter-spacing: 1px; text-shadow: var(--text-glow); }
  .tagline { font-size: 18px; line-height: 1.4; opacity: 0.9; }
  .small { display: flex; justify-content: flex-start; min-height: 38px; }
  .clock-sm { font-size: 30px; font-weight: var(--weight-thin); line-height: 1; text-shadow: var(--text-glow-soft); }
  @container desktop-pages (max-height: 580px) {
    .clock { font-size: clamp(44px, 40cqh - 144px, 72px); }
    .clock-sm { font-size: 24px; }
    .tagline { font-size: 16px; }
  }
  @container phone (min-width: 540px) and (max-height: 480px) {
    .big { display: flex; align-items: center; justify-content: space-evenly; }
    .clock { font-size: 36px; }
  }
}
</style>
