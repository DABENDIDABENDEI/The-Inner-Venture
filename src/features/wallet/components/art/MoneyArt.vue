<script setup lang="ts">
// 轉帳的圖案：口金包、藍色錢包、紙飛機郵票、雙箭頭、流星。
import { useId } from 'vue'
import type { Wrap } from '../../types'
import ClothFill from './ClothFill.vue'
import SealArt from './SealArt.vue'
import { stampPath, starPath } from './shapes'

defineProps<{ wrap: Wrap }>()
const weave = `m${useId()}`
const PURSE = 'M26 50h68c12 9 18 25 18 38 0 15-10 22-27 22H35C18 110 8 103 8 88c0-13 6-29 18-38z'
const ARROW = 'M34 73h27V59.500q0-4 3.500-1.500l25 20q3 2.500 0 5l-25 20q-3.500 2.500-3.500-1.500V88H34q-3 0-3-3v-9q0-3 3-3z'
const WALLET = 'M24 30h64q14 0 14 14v46q0 14-14 14H24q-14 0-14-14V44q0-14 14-14z'
const PLANE = ['M12 60 106 20 76 100 52 76z', 'M106 20 52 76l4 24 12-15z', 'M12 60 106 20 52 76z']
const FAR = 'M46 14h34V2q0-5 4-2l30 25q3 3 0 6L84 56q-4 3-4-2V42H46z'
const TAILS = ['M66 54 108 12', 'M52 42 78 16', 'M78 68l26-26']
</script>

<template>
  <svg class="money" viewBox="0 0 120 120" :data-wrap="wrap" data-tint="transfer" aria-hidden="true">
    <defs><ClothFill :id="weave" :wrap="wrap" /></defs>
    <g v-if="wrap === 'cloth'" transform="rotate(-3 60 60)">
      <path :d="PURSE" class="body" /><path :d="PURSE" :fill="`url(#${weave})`" /><path :d="PURSE" class="line" />
      <path d="M29 59c-9 8-13 20-13 29 0 10 7 14 19 14h50c12 0 19-4 19-14 0-9-4-21-13-29" class="seam" />
      <path d="M15 54c0-16 24-23 45-23s45 7 45 23q0 5-6 4-39-10-78 0-6 1-6-4z" class="gold line" />
      <circle cx="49" cy="25" r="11" class="gold line" /><circle cx="71" cy="25" r="11" class="gold line" /><path d="M44 21q2-3 5-3M66 21q2-3 5-3" class="shine" />
      <path :d="ARROW" class="arrow" />
    </g>
    <g v-else-if="wrap === 'star'" transform="rotate(-5 60 60)">
      <path d="M28 14h52q6 0 6 6v30H22V20q0-6 6-6z" class="note" /><path d="M34 23h40" class="mark" />
      <path :d="WALLET" class="body" /><path :d="WALLET" :fill="`url(#${weave})`" /><path :d="WALLET" class="line" />
      <path d="M25 38h62q7 0 7 7M17 46v43q0 8 8 8h62q7 0 7-7" class="seam" />
      <path d="M78 52h28q7 0 7 7v16q0 7-7 7H78a15 15 0 0 1 0-30z" class="flap line" />
      <g transform="translate(62 49) scale(.36)"><SealArt wrap="star" /></g>
      <path d="M26 64h16V55.500q0-3 2.500-1.200l16 12.500q2 1.700 0 3.400l-16 12.500Q42 84 42 81v-8H26z" class="arrow" />
    </g>
    <g v-else-if="wrap === 'stamp'" transform="rotate(-6 60 60)">
      <path :d="stampPath(9, 9, 102, 102, 7, 7, 4)" class="sheet" />
      <path d="M22 22h76v76H22z" class="body line thin" /><path d="M24 80q14-12 26-4t26-4 21-3v28H24z" class="cloud" />
      <g transform="translate(6 1) scale(.92)"><path :d="PLANE[0]" class="plane" /><path :d="PLANE[1]" class="fold" /><path :d="PLANE[2]" class="plane" /><path d="M52 76 56 100l12-15" class="line thin" /></g>
      <path d="M30 92q-4-8 4-12" class="trail" />
    </g>
    <g v-else-if="wrap === 'comic'">
      <path :d="starPath(60, 60, 58, 42, 12, -84)" class="burst" />
      <g transform="translate(-12 18) rotate(-6 60 40)"><path :d="FAR" class="cast" transform="translate(4 5)" /><path :d="FAR" class="hot" /></g>
      <g transform="rotate(174 60 60) translate(-12 20)"><path :d="FAR" class="cast" transform="translate(-4 -5)" /><path :d="FAR" class="body" /><path :d="FAR" :fill="`url(#${weave})`" /><path :d="FAR" class="line" /></g>
    </g>
    <g v-else>
      <circle cx="60" cy="60" r="52" class="body" /><circle cx="60" cy="60" r="52" :fill="`url(#${weave})`" /><circle cx="60" cy="60" r="52" class="line" />
      <circle cx="60" cy="60" r="45" class="seam" />
      <path v-for="d in TAILS" :key="d" :d="d" class="tail" /><path v-for="d in TAILS" :key="`i${d}`" :d="d" class="tail in" />
      <path :d="starPath(48, 72, 27, 14.500)" class="gold line round" /><path :d="starPath(48, 72, 27, 14.500)" class="gold" /><path d="M39 67q1-6 6-10" class="shine" />
      <path :d="starPath(90, 84, 7, 2.800, 4)" class="gold" /><path :d="starPath(30, 34, 6, 2.400, 4)" class="gold" />
    </g>
  </svg>
</template>

<style scoped>
@layer features {
  .money { display: block; overflow: visible; }
  .body { fill: var(--tint); }
  .flap { fill: color-mix(in srgb, var(--tint) 80%, var(--w-halo)); }
  .line { stroke: var(--w-line); stroke-width: 4.500; stroke-linejoin: round; stroke-linecap: round; }
  path.line:not(.gold, .flap, .body) { fill: none; }
  circle.line:not(.gold) { fill: none; }
  .thin { stroke-width: 3; }
  .round { stroke-width: 10; }
  .gold { fill: var(--w-seal); }
  .hot { fill: var(--w-seal); stroke: var(--w-line); stroke-width: 5; stroke-linejoin: round; }
  .seam { fill: none; stroke: var(--w-thread); stroke-width: calc(var(--w-edge-size) * 1.2px); stroke-dasharray: var(--w-edge-dash); stroke-linecap: var(--w-edge-cap); }
  .arrow { fill: var(--w-halo); stroke: var(--w-line); stroke-width: 4; stroke-linejoin: round; }
  .note { fill: var(--tint-page); stroke: var(--w-line); stroke-width: 4; stroke-linejoin: round; }
  .mark { fill: none; stroke: var(--w-seal-deep); stroke-width: 4; stroke-linecap: round; }
  .shine { fill: none; stroke: var(--w-halo); stroke-width: 3.500; stroke-linecap: round; opacity: 0.85; }
  .sheet { fill: var(--w-paper); stroke: var(--w-line); stroke-width: 3; }
  .cloud, .plane { fill: var(--w-halo); }
  .cloud { opacity: 0.55; }
  .plane { stroke: var(--w-line); stroke-width: 3; stroke-linejoin: round; }
  .fold { fill: var(--tint-deep); stroke: var(--w-line); stroke-width: 3; stroke-linejoin: round; }
  .trail { fill: none; stroke: var(--w-line); stroke-width: 3; stroke-linecap: round; stroke-dasharray: 1 6; }
  .cast { fill: var(--w-line); }
  .burst { fill: var(--w-paper); stroke: var(--w-line); stroke-width: 3.500; stroke-linejoin: round; }
  .tail { fill: none; stroke: var(--w-line); stroke-width: 13; stroke-linecap: round; }
  .tail.in { stroke: var(--w-seal-dot); stroke-width: 5; }
}
</style>
