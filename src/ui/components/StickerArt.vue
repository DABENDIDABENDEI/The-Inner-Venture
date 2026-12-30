<script lang="ts">
// 紙上的小貼紙，白邊像剪下來的。形狀寫在這裡，顏色在 tokens-sheet.css。
import type { Sticker } from '@/core/paper'

interface Shape { d: string; fill: string; line?: boolean }
const eyes = (y: number): string => `M9.3 ${y}h.01M14.7 ${y}h.01`
const ART: Record<Sticker, Shape[]> = {
  star: [{ d: 'M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.3l-5.9 3.2 1.2-6.5L2.5 9.4l6.6-.9z', fill: 'gold' }],
  heart: [{ d: 'M12 21C5 16.5 2.5 13 2.5 9.2A4.9 4.9 0 0 1 12 7.5a4.9 4.9 0 0 1 9.5 1.7C21.5 13 19 16.5 12 21z', fill: 'rose' }],
  moon: [{ d: 'M20 14.8A8.8 8.8 0 1 1 9.6 3.5a7 7 0 0 0 10.4 11.3z', fill: 'lilac' }, { d: 'M18 3.5l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z', fill: 'gold' }],
  sun: [{ d: 'M12 1.5l1.6 2.9 3-1.5.3 3.3 3.3.3-1.5 3 2.9 1.6-2.9 1.6 1.5 3-3.3.3-.3 3.3-3-1.5L12 21.5l-1.6-2.9-3 1.5-.3-3.3-3.3-.3 1.5-3L2.4 11.9l2.9-1.6-1.5-3 3.3-.3.3-3.3 3 1.5z', fill: 'gold' }, { d: 'M7.5 11.7a4.5 4.5 0 1 0 9 0a4.5 4.5 0 1 0-9 0', fill: 'peach' }, { d: eyes(11.5), fill: 'cocoa', line: true }],
  cloud: [{ d: 'M6.5 19h11a4.4 4.4 0 0 0 .5-8.8A6.4 6.4 0 0 0 5.7 9.5 4.8 4.8 0 0 0 6.5 19z', fill: 'white' }, { d: eyes(14), fill: 'cocoa', line: true }, { d: 'M11 15.6q1 .9 2 0', fill: 'cocoa', line: true }],
  rain: [{ d: 'M12 2.5s6.5 7.2 6.5 11.8a6.5 6.5 0 0 1-13 0C5.5 9.7 12 2.5 12 2.5z', fill: 'sky' }, { d: 'M9 14a3.2 3.2 0 0 0 1.6 3', fill: 'white', line: true }],
  flower: [{ d: 'M12 11.5c-3-1.5-4-8.5 0-8.5s3 7 0 8.5c2.3-2.4 9-4.6 9.7-.7s-5.7 3.3-9.7.7c3 1.5 6.5 7 3.4 9s-4.4-5-3.4-9c1 4 .2 10.6-3.2 9s0-7.5 3.2-9c-4 2.6-10.5 3-9.7-.9s7.4-1.5 9.7.9z', fill: 'rose' }, { d: 'M9.4 11.8a2.6 2.6 0 1 0 5.2 0a2.6 2.6 0 1 0-5.2 0', fill: 'gold' }],
  leaf: [{ d: 'M4 20C3 9 10 3.5 21 3c0 11-5 18-14 15.5z', fill: 'leaf' }, { d: 'M4 20C8 14 12 10.5 16.5 7.5', fill: 'white', line: true }],
  coffee: [{ d: 'M16.5 11h1.8a2.7 2.7 0 0 1 0 5.5h-2', fill: 'cocoa', line: true }, { d: 'M4.5 9.5h12.5v5.5a5 5 0 0 1-5 5H9.5a5 5 0 0 1-5-5z', fill: 'cream' }, { d: 'M4.5 9.5h12.5v2.3h-12.5z', fill: 'cocoa' }, { d: 'M9 3.5c-1 1.5 1 2 0 3.7M12.7 3.5c-1 1.5 1 2 0 3.7', fill: 'cocoa', line: true }],
  cake: [{ d: 'M3.5 12.5L20.5 8v11.5h-17z', fill: 'cream' }, { d: 'M3.5 12.5L20.5 8v3.5l-17 4.5z', fill: 'rose' }, { d: 'M9.8 7.3a2.4 2.4 0 1 0 4.8 0a2.4 2.4 0 1 0-4.8 0', fill: 'rose' }],
  cat: [{ d: 'M4.5 20.5V9L6.8 3.5l3.6 4h3.2l3.6-4L19.5 9v11.5z', fill: 'peach' }, { d: eyes(13), fill: 'cocoa', line: true }, { d: 'M10.5 15.5q.75.9 1.5 0q.75.9 1.5 0', fill: 'cocoa', line: true }],
  note: [{ d: 'M9 17.5V5l10.5-2v12.3', fill: 'lilac', line: true }, { d: 'M3.5 17.5a3 2.5 0 1 0 6 0a3 2.5 0 1 0-6 0M13.5 15.3a3 2.5 0 1 0 6 0a3 2.5 0 1 0-6 0', fill: 'lilac' }],
}
</script>

<script setup lang="ts">
withDefaults(defineProps<{ name: Sticker; size?: number }>(), { size: 40 })
</script>

<template>
  <svg class="sticker" viewBox="-1 -1 26 26" :width="size" :height="size" aria-hidden="true">
    <path v-for="(s, i) in ART[name]" :key="i" :d="s.d" :class="{ line: s.line }" :style="{ '--c': `var(--stick-${s.fill})` }" />
  </svg>
</template>

<style scoped>
@layer components {
  .sticker { flex: none; overflow: visible; filter: drop-shadow(1.2px 0 0 var(--stick-white)) drop-shadow(-1.2px 0 0 var(--stick-white)) drop-shadow(0 1.2px 0 var(--stick-white)) drop-shadow(0 -1.2px 0 var(--stick-white)) drop-shadow(0 2px 2px rgb(var(--sheet-shade-rgb) / 0.28)); }
  path { fill: var(--c); }
  .line { fill: none; stroke: var(--c); stroke-width: 1.7; stroke-linecap: round; stroke-linejoin: round; }
}
</style>
