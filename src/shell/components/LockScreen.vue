<script setup lang="ts">
// 鎖屏：桌布上顯示日期、農曆和大時間，底部提示上滑解鎖。點提示也能解鎖（鍵盤、讀屏軟體）。
import { computed } from 'vue'
import { formatLunar, formatMonthDayWeekday, formatTime, useI18n } from '@/core/i18n'
import { Icon } from '@/ui'
import WallpaperLayer from './WallpaperLayer.vue'
import { useNow } from '../composables/useNow'
import { unlock } from '../composables/useLock'
import { useSwipeUnlock } from '../composables/useSwipeUnlock'

const { t } = useI18n()
const now = useNow()
const time = computed(() => formatTime(now.value))
const date = computed(() => [formatMonthDayWeekday(now.value), formatLunar(now.value)].filter(Boolean).join('  '))
const swipe = useSwipeUnlock(unlock)
const style = computed(() => ({
  transform: swipe.leaving.value ? 'translateY(-100%)' : `translateY(${swipe.offset.value}px)`,
  opacity: swipe.leaving.value ? 0 : 1,
  transition: swipe.dragging.value ? 'none' : undefined,
}))
</script>

<template>
  <div
    data-part="lock-screen" class="lock" :style="style" role="dialog" :aria-label="t('shell.lock.label')"
    @pointerdown="swipe.down" @pointermove="swipe.moveTo" @pointerup="swipe.up" @pointercancel="swipe.up" @wheel.passive="swipe.wheel"
  >
    <WallpaperLayer />
    <span class="shade" aria-hidden="true" />
    <Icon name="lock" :size="22" class="pad" />
    <div data-part="date-line" class="date">{{ date }}</div>
    <time data-part="clock" class="clock">{{ time }}</time>
    <div class="serif tagline">{{ t('shell.home.taglineDay') }}</div>
    <button type="button" class="hint" @click="swipe.leave">
      <Icon name="up" :size="20" class="chev" />
      <span>{{ t('shell.lock.hint') }}</span>
    </button>
  </div>
</template>

<style scoped>
@layer components {
  .lock {
    position: absolute; inset: 0; z-index: 40; display: flex; flex-direction: column; align-items: center;
    padding: calc(var(--screen-top) + 28px) 24px calc(var(--safe-bottom) + 28px);
    box-shadow: 0 10px 40px rgba(5, 8, 24, 0.35);
    text-shadow: var(--text-shadow); touch-action: none; user-select: none; -webkit-user-select: none; cursor: grab;
    transition: transform 0.28s cubic-bezier(.2, .8, .2, 1), opacity 0.28s ease; zoom: var(--ui-zoom, 1);
  }
  .lock > :where(:not([data-part=wallpaper], .shade)) { position: relative; z-index: 1; }
  .shade { position: absolute; inset: 0; background: linear-gradient(180deg, rgba(10, 16, 48, 0.16), transparent 40%, rgba(10, 16, 48, 0.22)); }
  .pad { opacity: 0.9; }
  .date { margin-top: 18px; font-size: 15px; letter-spacing: 1px; white-space: pre; }
  .clock { display: block; margin-top: 4px; font-size: 84px; font-weight: var(--weight-light); line-height: 1.05; letter-spacing: 2px; text-shadow: var(--text-glow); }
  .tagline { margin-top: 4px; font-size: 17px; opacity: 0.85; }
  .hint { margin-top: auto; display: flex; flex-direction: column; align-items: center; gap: 2px; padding: 8px 20px; font-size: 13px; letter-spacing: 2px; opacity: 0.9; }
  .chev { animation: nudge 1.6s ease-in-out infinite; }
  @keyframes nudge { 0%, 100% { transform: translateY(0); opacity: 0.6; } 50% { transform: translateY(-6px); opacity: 1; } }
  @media (prefers-reduced-motion: reduce) { .chev { animation: none; } .lock { transition: none; } }
}
</style>
