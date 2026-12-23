<script setup lang="ts">
// 主畫面的日曆。預設 4x4 是整個月；4x2 只留今天那一週；2x2 是大大的今天日期和經期預測。
import { useI18n } from '@/core/i18n'
import { featureRoute, type WidgetSize } from '@/core/feature'
import { GlassCard, AsyncBlock } from '@/ui'
import { useMonthWidget } from '../composables/useMonthWidget'

defineProps<{ size?: WidgetSize }>()
const { t } = useI18n()
const { data, loading, error, reload, cells, weekCells, year, month, day, weekday, monthEn, monthLocal } = useMonthWidget()
const WEEK = ['S', 'M', 'T', 'W', 'T', 'F', 'S']
</script>

<template>
  <GlassCard class="w" :data-size="size" :aria-label="t('calendar.widget.label')">
    <RouterLink :to="featureRoute('calendar', 'home')" class="head">
      <span class="serif month">{{ monthEn }}</span>
      <span class="ym">{{ t('calendar.widget.yearMonth', { year, month: monthLocal }) }}</span>
    </RouterLink>
    <AsyncBlock :loading="loading" :error="error" @retry="reload">
      <RouterLink v-if="size === '2x2'" :to="featureRoute('calendar', 'home')" class="today">
        <span class="serif num">{{ day }}</span>
        <span class="wd">{{ weekday }}</span>
      </RouterLink>
      <div v-if="size !== '2x2'" class="week" aria-hidden="true"><span v-for="(w, i) in WEEK" :key="i">{{ w }}</span></div>
      <div v-if="size !== '2x2'" class="days" :class="{ six: size !== '4x2' && cells.length > 35 }">
        <template v-for="c in size === '4x2' ? weekCells : cells" :key="c.key">
          <span v-if="c.kind === 'blank'" />
          <span v-else class="d" :data-strip="c.strip ?? undefined" :data-state="c.isToday ? 'today' : undefined">
            <span class="n">{{ c.record.day }}</span>
          </span>
        </template>
      </div>
      <div class="foot">
        <span class="fc"><i class="pink" aria-hidden="true" />{{ data?.forecast ? t('calendar.widget.forecast', { month, start: data.forecast.start, end: data.forecast.end }) : t('calendar.widget.noForecast') }}</span>
        <RouterLink v-if="size !== '2x2'" class="rec" :to="featureRoute('calendar', 'home')">{{ t('calendar.widget.record') }}</RouterLink>
      </div>
    </AsyncBlock>
  </GlassCard>
</template>

<style scoped>
@layer features {
  .head { display: flex; align-items: baseline; justify-content: space-between; color: inherit; text-decoration: none; }
  .month { font-size: 26px; line-height: 1.2; }
  .ym { font-size: 11px; letter-spacing: 2px; opacity: 0.85; }
  .week, .days { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); text-align: center; }
  .week { margin-top: 8px; font-size: 10px; letter-spacing: 1px; opacity: 0.8; }
  .days { margin-top: 4px; font-size: 14px; }
  .d { height: 34px; display: flex; align-items: center; justify-content: center; }
  .d[data-strip] { height: 28px; margin: 3px 0; background: var(--accent-soft); }
  .d[data-strip='start'] { border-radius: 14px 0 0 14px; }
  .d[data-strip='end'] { border-radius: 0 14px 14px 0; }
  .d[data-strip='single'] { border-radius: 14px; }
  .d[data-state='today'] .n {
    width: 30px; height: 30px; border-radius: 50%; display: flex; align-items: center; justify-content: center;
    background: var(--pill-bg); color: var(--pill-text); text-shadow: none; font-weight: var(--weight-regular);
  }
  .foot { margin-top: 10px; padding-top: 10px; border-top: 1px solid var(--hairline); display: flex; align-items: center; justify-content: space-between; gap: 8px; }
  .fc { display: flex; align-items: center; gap: 8px; font-size: 12px; }
  .pink { width: 7px; height: 7px; border-radius: 50%; background: var(--accent); box-shadow: var(--accent-glow); }
  .rec {
    height: 34px; padding: 0 16px; border-radius: 17px; display: flex; align-items: center; flex: none;
    background: var(--pill-bg); color: var(--pill-text); text-shadow: none; box-shadow: var(--pill-glow); font-size: 12px; font-weight: var(--weight-regular); text-decoration: none;
  }
  /* 外面給的格子比內容高時（電腦版），日期平均撐開，不在下面留一大塊空白。 */
  .w[data-size='4x4'] { display: flex; flex-direction: column; }
  .w[data-size='4x4'] .days { flex: 1 0 auto; align-items: center; }
  .w[data-size='2x2'] { height: var(--square-height, 168px); display: flex; flex-direction: column; }
  .w[data-size='2x2'] .month { font-size: 20px; }
  .w[data-size='2x2'] .ym { display: none; }
  .today { flex: 1; min-height: 0; display: flex; align-items: baseline; gap: 8px; color: inherit; text-decoration: none; }
  .num { font-size: 56px; line-height: 1; text-shadow: var(--text-glow-soft); }
  .wd { font-size: 12px; letter-spacing: 1px; opacity: 0.85; }
  .w[data-size='2x2'] .foot { margin-top: 0; padding-top: 6px; }
  .w[data-size='2x2'] .fc { font-size: 11px; gap: 5px; }
  @container desktop-pages (max-height: 740px) {
    .days { --day: clamp(21px, 6cqh - 6px, 34px); }
    .d { height: var(--day); }
    .d[data-strip] { height: calc(var(--day) - 2px); margin: 1px 0; }
    .d[data-state='today'] .n { width: min(30px, var(--day)); height: min(30px, var(--day)); }
    .week { margin-top: 2px; }
    .foot { margin-top: 6px; padding-top: 6px; }
  }
  @container desktop-pages (max-height: 490px) {
    .month { font-size: 20px; }
    .foot { margin-top: 3px; padding-top: 3px; }
    .rec { padding-inline: 10px; }
  }
  @container desktop-pages (max-height: 740px) {
    .days.six { --day: clamp(18px, 5cqh - 5px, 29px); }
  }
  @container desktop-pages (max-height: 420px) {
    .days { font-size: 12px; }
    .fc { font-size: 11px; gap: 3px; }
    .rec { padding-inline: 6px; }
  }
  /* 電腦側邊欄：小月曆，不放「記錄」按鈕。 */
  @container side-column (max-width: 300px) {
    .month { font-size: 22px; }
    .ym { letter-spacing: 0.5px; }
    .days { font-size: 13px; }
    .d { height: 30px; }
    .d[data-strip] { height: 24px; }
    .d[data-state='today'] .n { width: 26px; height: 26px; }
    .rec { display: none; }
  }
}
</style>
