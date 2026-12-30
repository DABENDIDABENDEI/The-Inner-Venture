<script setup lang="ts">
// 主畫面的番茄鐘。預設 4x2：圓環＋今天完成多少＋開始／休息；2x2 只留圓環和開始；4x1 是一長條：時間、標題、開始。
import { computed, onBeforeUnmount, onMounted } from 'vue'
import { on } from '@/core/events'
import { useI18n } from '@/core/i18n'
import { useRepoQuery, featureRoute, type WidgetSize } from '@/core/feature'
import { GlassCard } from '@/ui'
import type { PomodoroRepo } from '../data/repo'
import type { PomoToday } from '../types'
import { mmss } from '../logic/clock'
import { options } from '../logic/options'
import { timer } from '../logic/timer'

defineProps<{ size?: WidgetSize }>()
const { t } = useI18n()
const { data, refresh } = useRepoQuery<PomodoroRepo, PomoToday>('pomodoro', (r) => r.getToday())
const C = 2 * Math.PI * 45
/** 沒有在倒數時顯示一輪多久，圓環是固定的樣子。 */
const live = computed(() => timer.begun.value && timer.left.value > 0)
const time = computed(() => mmss(live.value ? timer.left.value : options.value.focus * 60))
const arc = computed(() => `${C * (live.value ? timer.left.value / timer.total.value : 0.75)} ${C}`)
let tick: ReturnType<typeof setInterval> | undefined
onMounted(() => { tick = setInterval(timer.sync, 1000) })
const off = on('pomodoro:finished', () => { void refresh() })
onBeforeUnmount(() => { clearInterval(tick); off() })
</script>

<template>
  <GlassCard class="w" :data-size="size" :aria-label="t('pomodoro.widget.label')" pad="18px">
    <div class="ring">
      <svg viewBox="0 0 100 100" aria-hidden="true">
        <circle cx="50" cy="50" r="45" class="track" />
        <circle cx="50" cy="50" r="45" class="glow" transform="rotate(-90 50 50)" :stroke-dasharray="arc" />
        <circle cx="50" cy="50" r="45" class="arc" transform="rotate(-90 50 50)" :stroke-dasharray="arc" />
      </svg>
      <span class="time">{{ time }}</span>
      <span class="serif unit">{{ t('pomodoro.widget.minutes') }}</span>
    </div>
    <span class="mini" aria-hidden="true">{{ time }}</span>
    <div class="side">
      <div class="txt">
        <div class="title">{{ t('pomodoro.widget.label') }}</div>
        <div v-if="data" class="sub">{{ t('pomodoro.widget.today', { done: data.done, minutes: data.minutes }) }}</div>
      </div>
      <div class="btns">
        <RouterLink class="pill" :to="featureRoute('pomodoro', 'home', { mode: 'focus' })">{{ t(live && timer.mode.value === 'focus' ? 'pomodoro.resume' : 'pomodoro.widget.start') }}</RouterLink>
        <RouterLink class="ghost" :to="featureRoute('pomodoro', 'home', { mode: 'rest' })">{{ t('pomodoro.widget.rest', { n: options.rest }) }}</RouterLink>
      </div>
    </div>
  </GlassCard>
</template>

<style scoped>
@layer features {
  .w { display: flex; align-items: center; gap: 18px; }
  .ring { position: relative; width: 124px; height: 124px; flex: none; display: flex; flex-direction: column; align-items: center; justify-content: center; border-radius: 50%; background: var(--ring-fill, none); color: var(--ring-text, inherit); }
  .ring::before { content: ''; position: absolute; z-index: 1; top: -13%; left: 50%; width: 46%; aspect-ratio: 5 / 3; translate: -50% 0; background: var(--ring-top, none) center / contain no-repeat; }
  .ring svg { position: absolute; inset: 0; width: 100%; height: 100%; fill: none; }
  .track { stroke: var(--track); stroke-width: 1.2; }
  .glow { stroke: var(--ring-line, rgb(var(--ink-rgb))); stroke-width: 3; opacity: 0.5; filter: blur(2px); }
  .arc { stroke: var(--ring-line, rgb(var(--ink-rgb))); stroke-width: 1.2; }
  .time { position: relative; font-size: 28px; font-weight: var(--weight-thin); line-height: 1.1; text-shadow: var(--text-glow-soft); }
  .unit { position: relative; font-size: 13px; opacity: 0.85; }
  .side { flex: 1; min-width: 0; }
  .title { font-size: 16px; letter-spacing: 2px; }
  .sub { font-size: 11.5px; opacity: 0.85; }
  .btns { display: flex; flex-direction: column; gap: 8px; margin-top: 12px; }
  .pill, .ghost { height: 40px; border-radius: 20px; display: flex; align-items: center; justify-content: center; font-size: 13px; font-weight: var(--weight-regular); color: inherit; text-decoration: none; }
  .pill { background: var(--pill-bg); color: var(--pill-text); text-shadow: none; box-shadow: var(--pill-glow); }
  .ghost { border: 1px solid var(--ghost-border); background: var(--ghost-bg); }
  .mini { display: none; }
  /* 圓環取寬和高（扣掉按鈕）比較小的那個，卡片瘦高時才不會超出去。 */
  .w[data-size='2x2'] { container-type: size; height: var(--square-height, 168px); flex-direction: column; justify-content: center; gap: 8px; }
  .w[data-size='2x2'] .ring { width: min(100cqw, 100cqh - 42px); height: auto; aspect-ratio: 1; }
  .w[data-size='2x2'] .time { font-size: 22px; }
  .w[data-size='2x2'] .unit, .w[data-size='2x2'] .txt, .w[data-size='2x2'] .ghost { display: none; }
  .w[data-size='2x2'] .side { flex: none; width: 100%; }
  .w[data-size='2x2'] .btns { margin-top: 0; }
  .w[data-size='2x2'] .pill { height: 34px; }
  .w[data-size='4x1'] .ring, .w[data-size='4x1'] .ghost { display: none; }
  .w[data-size='4x1'] .mini { display: block; font-size: 26px; font-weight: var(--weight-thin); text-shadow: var(--text-glow-soft); }
  .w[data-size='4x1'] { gap: 14px; }
  .w[data-size='4x1'] .side { display: flex; align-items: center; gap: 10px; }
  .w[data-size='4x1'] .txt { flex: 1; min-width: 0; }
  .w[data-size='4x1'] .title { font-size: 14px; }
  .w[data-size='4x1'] .btns { margin-top: 0; }
  .w[data-size='4x1'] .pill { padding: 0 18px; }
  @container desktop-pages (max-height: 645px) {
    .w { gap: 10px; }
    .ring { width: clamp(80px, 20cqh, 110px); height: auto; aspect-ratio: 1; }
    .time { font-size: 22px; }
    .btns { flex-direction: row; margin-top: 6px; gap: 4px; }
    .pill, .ghost { flex: 1; font-size: 12px; }
  }
  @container phone (min-width: 540px) and (max-height: 480px) {
    .ring { width: 72px; }
    .w { gap: 6px; }
    .time { font-size: 19px; }
    .btns { flex-wrap: wrap; }
  }
  /* 電腦側邊欄：圓環小一點，按鈕才放得下。 */
  @container side-column (max-width: 300px) {
    .w { gap: 14px; }
    .ring { width: 98px; height: 98px; }
    .time { font-size: 23px; }
    .title { font-size: 14px; letter-spacing: 1px; }
    .pill, .ghost { height: 34px; font-size: 12px; }
  }
}
</style>
