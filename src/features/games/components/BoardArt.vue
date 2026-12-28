<script setup lang="ts">
// 棋盤的線：每種棋不同，棋子另外畫在上面。flip 時整張轉 180 度，字保持正的。
import { computed } from 'vue'
import { useI18n } from '@/core/i18n'
import { DEN, HOME, RIVER, RULES, TRAPS, type BoardId } from '../logic/boards'

const props = defineProps<{ game: BoardId; flip: boolean }>()
const { t } = useI18n()
const layout = computed(() => RULES[props.game].layout)
const line = (x1: number, y1: number, x2: number, y2: number): string => `M${x1} ${y1}L${x2} ${y2}`
const range = (from: number, to: number): number[] => Array.from({ length: to - from + 1 }, (_, i) => from + i)

const PATHS: Record<BoardId, string> = {
  gomoku: range(0, 14).map((i) => line(0.5, i + 0.5, 14.5, i + 0.5) + line(i + 0.5, 0.5, i + 0.5, 14.5)).join(''),
  xiangqi: [
    ...range(0, 9).map((y) => line(0.5, y + 0.5, 8.5, y + 0.5)),
    ...range(0, 8).map((x) => (x % 8 ? line(x + 0.5, 0.5, x + 0.5, 4.5) + line(x + 0.5, 5.5, x + 0.5, 9.5) : line(x + 0.5, 0.5, x + 0.5, 9.5))),
    ...[0.5, 7.5].map((y) => line(3.5, y, 5.5, y + 2) + line(5.5, y, 3.5, y + 2)),
  ].join(''),
  checkers: '',
  jungle: [...range(0, 9).map((y) => line(0, y, 7, y)), ...range(0, 7).map((x) => line(x, 0, x, 9))].join(''),
}
const STARS = [[3, 3], [11, 3], [7, 7], [3, 11], [11, 11]]
/** 鬥獸棋的陷阱和獸穴；字跟著翻面，不會倒過來。 */
const signs = computed(() => ([1, -1] as const).flatMap((side) => [...TRAPS[side].map((cell) => ({ cell, side, text: t('games.board.trap') })), { cell: DEN[side], side, text: t('games.board.den') }]))
const at = (cell: number) => layout.value.spots[cell]
const homeOf = (cell: number): string | undefined => (HOME[1].includes(cell) ? 'one' : HOME[-1].includes(cell) ? 'two' : undefined)
const upright = (x: number, y: number): string | undefined => (props.flip ? `rotate(180 ${x} ${y})` : undefined)
</script>

<template>
  <svg class="art" :viewBox="`0 0 ${layout.w} ${layout.h}`" aria-hidden="true" :data-flip="flip || undefined">
    <template v-if="game === 'jungle'">
      <rect v-for="cell in RIVER" :key="cell" class="water" :x="at(cell).x - 0.5" :y="at(cell).y - 0.5" width="1" height="1" />
      <g v-for="s in signs" :key="s.cell" :data-side="s.side > 0 ? 'one' : 'two'">
        <rect class="sign" :x="at(s.cell).x - 0.5" :y="at(s.cell).y - 0.5" width="1" height="1" />
        <text :x="at(s.cell).x" :y="at(s.cell).y" :transform="upright(at(s.cell).x, at(s.cell).y)">{{ s.text }}</text>
      </g>
    </template>
    <template v-else-if="game === 'checkers'">
      <circle v-for="(s, cell) in layout.spots" :key="cell" class="hole" :data-side="homeOf(cell)" :cx="s.x" :cy="s.y" r="0.36" />
    </template>
    <path v-if="PATHS[game]" class="lines" :d="PATHS[game]" />
    <template v-if="game === 'gomoku'"><circle v-for="[x, y] in STARS" :key="`${x}-${y}`" class="star" :cx="x + 0.5" :cy="y + 0.5" r="0.11" /></template>
    <template v-if="game === 'xiangqi'">
      <text class="river" x="2.5" y="5" :transform="upright(2.5, 5)">{{ t(`games.board.river.${flip ? 'right' : 'left'}`) }}</text>
      <text class="river" x="6.5" y="5" :transform="upright(6.5, 5)">{{ t(`games.board.river.${flip ? 'left' : 'right'}`) }}</text>
    </template>
  </svg>
</template>

<style scoped>
@layer features {
  .art { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; }
  .art[data-flip] { transform: rotate(180deg); }
  .lines { fill: none; stroke: rgb(var(--ink-rgb) / 0.42); stroke-width: 1; vector-effect: non-scaling-stroke; }
  .star { fill: rgb(var(--ink-rgb) / 0.6); }
  .hole { fill: rgb(var(--ink-rgb) / 0.09); stroke: rgb(var(--ink-rgb) / 0.32); stroke-width: 1; vector-effect: non-scaling-stroke; }
  .hole[data-side='one'] { fill: rgb(var(--piece-one-rgb) / 0.22); }
  .hole[data-side='two'] { fill: rgb(var(--piece-two-rgb) / 0.22); }
  .water { fill: rgb(var(--piece-two-rgb) / 0.28); }
  .sign { fill: rgb(var(--piece-one-rgb) / 0.16); }
  [data-side='two'] > .sign { fill: rgb(var(--ink-rgb) / 0.1); }
  text { font-size: 0.34px; fill: rgb(var(--ink-rgb) / 0.6); text-anchor: middle; dominant-baseline: central; }
  .river { font-size: 0.5px; letter-spacing: 0.3px; }
}
</style>
