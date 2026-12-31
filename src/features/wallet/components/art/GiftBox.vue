<script setup lang="ts">
// 包好的禮物。蝴蝶結、蓋子、盒身是分開的：step 是 bow 時蝴蝶結鬆開，lid 時蓋子飛起來。
import { computed, useId } from 'vue'
import type { Wrap } from '../../types'
import ClothFill from './ClothFill.vue'
import { HEART, MOON, stampPath, starPath } from './shapes'

const props = defineProps<{ wrap: Wrap; step?: 'bow' | 'lid' }>()
const weave = `g${useId()}`
const BASE = 'M36 90h128v78q0 14-14 14H50q-14 0-14-14z'
const LID = 'M38 64h124q12 0 12 12v12q0 12-12 12H38q-12 0-12-12V76q0-12 12-12z'
const LOOP = 'M98 60C78 32 46 20 36 38c-8 17 20 33 62 26z'
const TAIL = 'M93 66 60 106l17-1 7 14 20-46z'
const string = computed(() => props.wrap === 'stamp')
const TWINKLES = [starPath(62, 128, 9, 4.500), starPath(140, 122, 7, 3.500), starPath(70, 158, 6, 3), starPath(134, 156, 10, 5)]
</script>

<template>
  <svg class="box" viewBox="0 0 200 200" :data-wrap="wrap" data-tint="gift" :data-step="step" aria-hidden="true">
    <defs><ClothFill :id="weave" :wrap="wrap" :scale="1.500" /></defs>
    <path v-if="wrap === 'comic'" :d="BASE" class="cast" transform="translate(8 9)" />
    <g class="base">
      <path :d="BASE" class="body" /><path :d="BASE" :fill="`url(#${weave})`" />
      <template v-if="wrap === 'stamp'">
        <path d="M100 90v92" class="cord" /><path d="M100 90v92" class="cord in" />
        <g transform="rotate(7 138 138)"><path :d="stampPath(118, 112, 38, 46, 4, 5, 2.500)" class="stamp" /><path d="M124 118h26v34h-26z" class="pane" /><g transform="translate(124 122) scale(.26)"><path :d="HEART" class="heart" /></g></g>
        <circle cx="70" cy="136" r="17" class="mark" /><path d="M54 131q8-6 16 0t16 0M54 141q8-6 16 0t16 0" class="mark" />
      </template>
      <template v-else>
        <path d="M86 90h28v92H86z" class="band" /><path d="M86 90v92M114 90v92" class="line thin" />
        <path v-if="wrap === 'cloth'" d="M46 108v58q0 6 6 6h26M154 108v58q0 6-6 6h-26" class="seam" />
        <template v-else-if="wrap === 'star' || wrap === 'night'"><path v-for="d in TWINKLES" :key="d" :d="d" class="twinkle" /></template>
        <g v-if="wrap === 'night'" transform="translate(48 106) scale(.3)"><path :d="MOON" class="moon" /></g>
      </template>
      <path d="M36 98h128v14H36z" class="shade" /><path :d="BASE" class="line" />
    </g>
    <g class="lid">
      <path v-if="wrap === 'comic'" :d="LID" class="cast" transform="translate(8 9)" />
      <path :d="LID" class="cap" /><path :d="LID" :fill="`url(#${weave})`" />
      <template v-if="string"><path d="M100 64v36" class="cord" /><path d="M100 64v36" class="cord in" /></template>
      <template v-else><path d="M84 64h32v36H84z" class="band" /><path d="M84 64v36M116 64v36" class="line thin" /></template>
      <path v-if="wrap !== 'comic' && !string" d="M76 90H40q-5 0-5-5v-6q0-5 5-5h36M124 90h36q5 0 5-5v-6q0-5-5-5h-36" class="seam" />
      <path v-if="wrap === 'comic'" d="M38 73h24" class="gleam" />
      <path :d="LID" class="line" />
    </g>
    <g class="bow" :data-string="string || undefined">
      <g class="tail"><path :d="TAIL" class="cloth" /></g><g class="tail far"><path :d="TAIL" class="cloth" transform="matrix(-1 0 0 1 200 0)" /></g>
      <g class="loop"><path :d="LOOP" class="cloth" /><path v-if="string" :d="LOOP" class="cloth in" /><path v-else d="M50 40q14 4 34 18" class="crease" /></g>
      <g class="loop far"><path :d="LOOP" class="cloth" transform="matrix(-1 0 0 1 200 0)" /><path v-if="string" :d="LOOP" class="cloth in" transform="matrix(-1 0 0 1 200 0)" /><path v-else d="M150 40q-14 4-34 18" class="crease" /></g>
      <g class="knot">
        <path v-if="wrap === 'night' || wrap === 'star'" :d="starPath(100, 62, 23, 12)" class="cloth round" />
        <rect v-else x="86" y="48" width="28" height="28" rx="11" class="cloth" />
      </g>
    </g>
  </svg>
</template>

<style scoped>
@layer features {
  .box { display: block; overflow: visible; }
  .body { fill: var(--tint); }
  .cap { fill: color-mix(in srgb, var(--tint) 82%, var(--w-halo)); }
  .band { fill: var(--w-bow); }
  .line { fill: none; stroke: var(--w-line); stroke-width: 6; stroke-linejoin: round; }
  .thin { stroke-width: 4; }
  .shade { fill: var(--w-line); opacity: 0.12; }
  .cast { fill: var(--w-line); }
  .seam { fill: none; stroke: var(--w-thread); stroke-width: calc(var(--w-edge-size) * 1.7px); stroke-dasharray: var(--w-edge-dash); stroke-linecap: var(--w-edge-cap); }
  .gleam { fill: none; stroke: var(--w-halo); stroke-width: 7; stroke-linecap: round; }
  .twinkle, .moon { fill: var(--w-seal-dot); stroke: var(--w-seal-dot); stroke-width: 3; stroke-linejoin: round; }
  .cloth { fill: var(--w-bow); stroke: var(--w-line); stroke-width: 6; stroke-linejoin: round; }
  .round { stroke-width: 9; paint-order: stroke; }
  .crease { fill: none; stroke: var(--w-line); stroke-width: 4; stroke-linecap: round; }
  .cord { fill: none; stroke: var(--w-line); stroke-width: 13; }
  .cord.in { stroke: var(--w-bow-deep); stroke-width: 6; }
  [data-string] .loop .cloth { fill: none; stroke-width: 12; }
  [data-string] .loop .cloth.in { stroke: var(--w-bow-deep); stroke-width: 5.500; }
  [data-string] :is(.tail, .knot) .cloth { fill: var(--w-bow-deep); }
  .stamp { fill: var(--w-halo); stroke: var(--w-line); stroke-width: 2.500; }
  .pane { fill: var(--w-slip); }
  .heart { fill: var(--w-red); }
  .mark { fill: none; stroke: var(--w-line); stroke-width: 2.500; opacity: 0.55; }

  .loop, .tail, .knot, .lid { transform-box: view-box; }
  .loop, .tail, .knot { transform-origin: 100px 62px; transition: scale 380ms cubic-bezier(0.5, -0.3, 0.6, 1), rotate 420ms ease-in, translate 460ms cubic-bezier(0.5, 0, 0.9, 0.6), opacity 200ms 280ms; }
  .lid { transform-origin: 160px 90px; transition: translate 620ms cubic-bezier(0.2, 0.9, 0.3, 1), rotate 620ms ease-out, opacity 260ms 340ms; }
  /* 拉開：兩個圈往中間縮掉，帶子往下滑。 */
  [data-step] .loop { scale: 0.05 0.2; rotate: 24deg; opacity: 0; }
  [data-step] .loop.far { rotate: -24deg; }
  [data-step] .tail { translate: -22px 74px; rotate: -30deg; opacity: 0; }
  [data-step] .tail.far { translate: 22px 74px; rotate: 30deg; }
  [data-step] .knot { translate: 0 -34px; scale: 0.3; opacity: 0; }
  [data-step='lid'] .lid { translate: 46px -120px; rotate: 38deg; opacity: 0; }
}
</style>
