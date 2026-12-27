<script setup lang="ts">
// 發光進度環：外圈刻度、內圈倒數弧、中間玻璃圓盤顯示剩餘時間、模式、任務、白噪音。
import { computed } from 'vue'
import { useI18n } from '@/core/i18n'
import { Icon } from '@/ui'
import { buildTicks, mmss, ringOffset } from '../logic/clock'

const props = defineProps<{ left: number; total: number; running: boolean; rest: boolean; round: number; task: string; noise?: string }>()
const { t } = useI18n()
const C = 2 * Math.PI * 118
const ticks = buildTicks()
const time = computed(() => mmss(props.left))
const status = computed(() => {
  if (props.rest) return t(props.running ? 'pomodoro.restRunning' : 'pomodoro.restPaused')
  return t(props.running ? 'pomodoro.modeRunning' : 'pomodoro.modePaused', { n: props.round })
})
const offset = computed(() => ringOffset(props.left, props.total, C))
</script>

<template>
  <div class="wrap">
    <span class="wing l" aria-hidden="true" /><span class="wing r" aria-hidden="true" />
    <svg class="ring" viewBox="0 0 300 300" role="img" :aria-label="t('pomodoro.remaining', { time })">
      <defs><linearGradient id="pomo-arc" x1="0" y1="0" x2="1" y2="1"><stop offset="0" class="from" /><stop offset="1" class="to" /></linearGradient></defs>
      <circle cx="150" cy="150" r="140" class="track thin" />
      <line v-for="k in ticks" :key="k.angle" x1="150" y1="16" x2="150" :y2="k.long ? 26 : 21" :transform="`rotate(${k.angle} 150 150)`" class="tick" :class="{ long: k.long }" />
      <circle cx="150" cy="150" r="118" class="track" />
      <circle cx="150" cy="150" r="118" class="arc" transform="rotate(-90 150 150)" :stroke-dasharray="C" :stroke-dashoffset="offset" />
    </svg>
    <div class="disc">
      <span class="time">{{ time }}</span>
      <span class="mode"><Icon :name="running ? 'timer' : 'pause'" :size="13" />{{ status }}</span>
      <span v-if="!rest" class="task">{{ task }}</span>
      <span v-if="noise" class="noise"><Icon name="music" :size="11" />{{ noise }}</span>
    </div>
  </div>
</template>

<style scoped>
@layer features {
  /* 環的大小跟著剩下的高度走：螢幕矮時整個環（含中間圓盤和數字）等比縮小，不必捲動。 */
  .wrap {
    position: relative; overflow: clip; overflow-clip-margin: 16px; margin-top: 14px; flex: 0 1 300px; min-height: 168px;
    display: flex; align-items: center; justify-content: center; container-type: size;
    --d: min(300px, 100cqw, 100cqh);
  }
  .wing { position: absolute; top: calc(50% - var(--d) * 0.133); width: calc(var(--d) * 0.6); height: calc(var(--d) * 0.3); border-radius: 50%; background: var(--ring-glow); filter: blur(18px); opacity: 0.55; }
  .wing.l { left: -30px; transform: rotate(-18deg); }
  .wing.r { right: -30px; transform: rotate(18deg); }
  @container phone (min-width: 1000px) { .wing.l { left: 36px; } .wing.r { right: 36px; } }
  .ring { position: absolute; left: 50%; top: 50%; width: var(--d); height: var(--d); transform: translate(-50%, -50%); overflow: visible; fill: none; }
  .from { stop-color: var(--arc-from); }
  .to { stop-color: var(--arc-to); }
  .track { stroke: var(--track); stroke-width: 14; }
  .track.thin { stroke-width: 1; }
  .tick { stroke: rgb(var(--ink-rgb) / 0.35); stroke-width: 1.2; stroke-linecap: round; }
  .tick.long { stroke: rgb(var(--ink-rgb) / 0.8); }
  .arc { stroke: url(#pomo-arc); stroke-width: 14; stroke-linecap: round; filter: drop-shadow(0 0 8px rgb(var(--rose-soft-rgb) / 0.8)); transition: stroke-dashoffset 1s linear; }
  .disc {
    position: relative; width: calc(var(--d) * 0.653); height: calc(var(--d) * 0.653); border-radius: 50%; display: flex; flex-direction: column; align-items: center; justify-content: center;
    border: 1px solid var(--glass-border); background: var(--glass-bg); box-shadow: var(--glass-shadow); backdrop-filter: var(--glass-blur); -webkit-backdrop-filter: var(--glass-blur);
  }
  .time { font-size: calc(var(--d) * 0.193); font-weight: var(--weight-thin); line-height: 1.05; letter-spacing: 1px; font-variant-numeric: tabular-nums; text-shadow: 0 0 18px rgb(var(--ink-rgb) / 0.6); }
  .mode { display: flex; align-items: center; gap: 5px; font-size: 11.5px; opacity: 0.85; }
  .task { margin-top: 2px; font-size: 15px; font-weight: var(--weight-regular); letter-spacing: 2px; }
  .noise { display: flex; align-items: center; gap: 3px; font-size: 10.5px; color: var(--accent); }
}
</style>
