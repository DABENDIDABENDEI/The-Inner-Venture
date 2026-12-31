<script setup lang="ts">
// 封口：花朵鈕扣、星星、翅膀愛心、閃電、月牙。放在別的 SVG 裡（100×100 的座標）。
import type { Wrap } from '../../types'
import { BOLT, HEART, MOON, starPath, WING } from './shapes'

defineProps<{ wrap: Wrap }>()
const PETALS = Array.from({ length: 5 }, (_, i) => {
  const a = ((-90 + 72 * i) * Math.PI) / 180
  return { x: 50 + 22 * Math.cos(a), y: 50 + 22 * Math.sin(a), rim: [50 + 13 * Math.cos(a + 0.63), 50 + 13 * Math.sin(a + 0.63), 50 + 29 * Math.cos(a + 0.63), 50 + 29 * Math.sin(a + 0.63)] }
})
const STAR = starPath(50, 53, 41, 23)
const BANG = starPath(50, 50, 48, 34, 11, -80)
</script>

<template>
  <g class="seal" :data-seal="wrap">
    <template v-if="wrap === 'cloth'">
      <circle v-for="(p, i) in PETALS" :key="`o${i}`" :cx="p.x" :cy="p.y" r="17" class="face line" />
      <circle v-for="(p, i) in PETALS" :key="`f${i}`" :cx="p.x" :cy="p.y" r="17" class="face" />
      <circle cx="50" cy="50" r="20" class="face" />
      <line v-for="(p, i) in PETALS" :key="`l${i}`" :x1="p.rim[0]" :y1="p.rim[1]" :x2="p.rim[2]" :y2="p.rim[3]" class="crease" />
      <circle cx="50" cy="50" r="11.500" class="core" />
    </template>
    <template v-else-if="wrap === 'star'">
      <path :d="STAR" class="face line wide" /><path :d="STAR" class="face" />
      <path d="M37 45q3-9 9-17" class="shine" /><circle cx="41" cy="55" r="3" class="ink" /><circle cx="59" cy="55" r="3" class="ink" /><path d="M45 61q5 5 10 0" class="smile" />
    </template>
    <template v-else-if="wrap === 'stamp'">
      <path :d="WING" class="wing" /><path :d="WING" class="wing" transform="matrix(-1 0 0 1 100 0)" />
      <path d="M12 38q8 2 14 6M11 49q7 2 13 2" class="feather" /><path d="M88 38q-8 2-14 6M89 49q-7 2-13 2" class="feather" />
      <path :d="HEART" class="face line" /><path :d="HEART" class="face" /><path d="M31 40q0-7 6-8" class="shine" />
    </template>
    <template v-else-if="wrap === 'comic'">
      <path :d="BANG" class="bang" transform="translate(4 5)" /><path :d="BANG" class="burst" />
      <g transform="translate(12 12) scale(.76)"><path :d="BOLT" class="face line wide" /><path :d="BOLT" class="face" /></g>
    </template>
    <template v-else>
      <path :d="MOON" class="face line" /><path :d="MOON" class="face" /><path d="M28 34q-6 12 0 26" class="shine" />
      <path :d="starPath(76, 32, 12, 5, 4)" class="face tiny" />
    </template>
  </g>
</template>

<style scoped>
@layer features {
  .face { fill: var(--w-seal); }
  .line { stroke: var(--w-line); stroke-width: 10; stroke-linejoin: round; paint-order: stroke; }
  .wide { stroke-width: 12; }
  .crease { stroke: var(--w-line); stroke-width: 4; stroke-linecap: round; }
  .core { fill: var(--w-seal-dot); stroke: var(--w-line); stroke-width: 5; }
  .shine { fill: none; stroke: var(--w-halo); stroke-width: 5; stroke-linecap: round; opacity: 0.8; }
  .ink { fill: var(--w-line); }
  .smile, .feather { fill: none; stroke: var(--w-line); stroke-width: 3.500; stroke-linecap: round; }
  .feather { stroke-width: 3; }
  .wing { fill: var(--w-ear); stroke: var(--w-line); stroke-width: 5; stroke-linejoin: round; }
  .bang { fill: var(--w-line); }
  .burst { fill: var(--w-seal-dot); stroke: var(--w-line); stroke-width: 5; stroke-linejoin: round; }
  .tiny { stroke: var(--w-line); stroke-width: 3; stroke-linejoin: round; }
}
</style>
