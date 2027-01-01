<script setup lang="ts">
// 計劃頁的背景：日期後面是模糊的大字（今天顯示幾點，其他日子顯示幾月幾日），下面是走著的鐘，隔著資料夾看得到。只是襯底，不會擋到點擊。
// 進來時指針從前面轉到現在；turns 多一次（全部完成）就再轉一圈。放了桌布照片時不畫。
import { computed } from 'vue'
import { BlurDigits } from '@/ui'
import { useNow } from '../composables/useNow'

const props = defineProps<{ date: string; live: boolean; turns: number }>()
const now = useNow()
const two = (n: number): string => String(n).padStart(2, '0')
const text = computed(() => (props.live ? `${two(now.value.getHours())}:${two(now.value.getMinutes())}` : props.date.slice(5).replace('-', '/')))
/** 從今天零點算起，整點時才不會倒著轉回去。 */
const minute = computed(() => (now.value.getHours() * 60 + now.value.getMinutes()) * 6)
/** 打開這一頁的那一秒，之後由動畫自己走。 */
const second = -now.value.getSeconds()
const ticks = Array.from({ length: 60 }, (_, i) => ({ at: i * 6, long: i % 5 === 0 }))
const numbers = Array.from({ length: 12 }, (_, i) => i + 1)
</script>

<template>
  <div class="scene" aria-hidden="true">
    <BlurDigits class="big" :text="text" />
    <svg class="clock" viewBox="-100 -100 200 200">
      <circle r="98" /><circle r="92" class="thin" />
      <line v-for="x in ticks" :key="x.at" :class="{ thin: !x.long }" y1="-90" :y2="x.long ? -81 : -85" :transform="`rotate(${x.at})`" />
      <text v-for="n in numbers" :key="n" y="-66" :transform="`rotate(${n * 30})`">{{ n }}</text>
      <path :key="`h${turns}`" class="hand turn" d="M-2.6 14 0 -44 2.6 14z" :style="{ '--at': `${minute / 12}deg` }" />
      <path :key="`m${turns}`" class="hand turn" d="M-2 16 0 -68 2 16z" :style="{ '--at': `${minute}deg` }" />
      <line class="thin sweep" y1="18" y2="-78" :style="{ animationDelay: `${second}s` }" />
      <circle r="4.5" class="hand" />
    </svg>
  </div>
</template>

<style scoped>
@layer features {
  .scene { --draw: rgb(var(--ink-rgb) / 0.1); position: absolute; inset: 0; z-index: -1; overflow: hidden; pointer-events: none; }
  .big { --digits-size: clamp(120px, 40cqw, 190px); left: 50%; top: calc(var(--screen-top) + 26px); translate: -50% 0; font-weight: var(--weight-light); }
  .clock { position: absolute; left: calc(50% - 62cqw); bottom: -8cqw; width: 108cqw; max-width: 560px; rotate: -8deg; fill: none; stroke: var(--draw); stroke-width: 1.6; stroke-linecap: round; }
  /* 放了桌布照片：不畫，免得和照片打架。 */
  [data-photo] .scene { display: none; }
  .thin { stroke-width: 0.7; }
  text { fill: var(--draw); stroke: none; font-size: 15px; text-anchor: middle; }
  .hand { fill: var(--draw); stroke: none; }
  .turn { transform: rotate(var(--at)); transition: transform 0.6s cubic-bezier(0.3, 1.5, 0.5, 1); }
  @media (prefers-reduced-motion: no-preference) {
    .turn { animation: wind 1.4s cubic-bezier(0.2, 0.8, 0.2, 1) backwards; }
    @keyframes wind { from { transform: rotate(calc(var(--at) - 360deg)); } }
  }
  .sweep { animation: sweep 60s steps(60) infinite; }
  @keyframes sweep { to { transform: rotate(1turn); } }
  /* 電腦寬度：日期在左邊，鐘放在日期下面，整個看得到。 */
  @container phone (min-width: 1000px) {
    .big { --digits-size: 170px; left: 230px; }
    .clock { left: 24px; bottom: min(28px, 100cqh - 660px); width: min(36cqw, 100cqh - 400px); min-width: 300px; }
  }
  @media (prefers-reduced-motion: reduce) { .sweep { display: none; } }
}
</style>
