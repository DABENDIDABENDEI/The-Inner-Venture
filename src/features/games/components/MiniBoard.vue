<script setup lang="ts">
// 存檔用的小棋盤：只畫線和棋子的位置。
import { computed } from 'vue'
import { piecesAfter, RULES, type BoardId, type Move } from '../logic/boards'
import BoardArt from './BoardArt.vue'

const props = defineProps<{ game: BoardId; moves: Move[]; flip: boolean }>()
const layout = computed(() => RULES[props.game].layout)
const dots = computed(() => piecesAfter(props.game, props.moves).map((p) => ({ id: p.id, side: p.side > 0 ? 'one' : 'two', ...layout.value.spots[p.cell] })))
</script>

<template>
  <span class="mini" :data-game="game" :style="{ aspectRatio: `${layout.w} / ${layout.h}` }" aria-hidden="true">
    <BoardArt :game="game" :flip="flip" />
    <svg :viewBox="`0 0 ${layout.w} ${layout.h}`" :data-flip="flip || undefined"><circle v-for="d in dots" :key="d.id" :cx="d.x" :cy="d.y" r="0.42" :data-side="d.side" /></svg>
  </span>
</template>

<style scoped>
@layer features {
  .mini { position: relative; height: 62px; flex: none; overflow: hidden; border: 1px solid var(--glass-border); border-radius: 8px; background: var(--glass-bg); }
  svg { position: absolute; inset: 0; width: 100%; height: 100%; }
  svg[data-flip] { transform: rotate(180deg); }
  circle { fill: rgb(var(--piece-one-rgb)); stroke: rgb(var(--ink-rgb) / 0.35); stroke-width: 1; vector-effect: non-scaling-stroke; }
  circle[data-side='two'] { fill: rgb(var(--piece-two-rgb)); }
  .mini[data-game='gomoku'] circle { fill: rgb(var(--piece-dark-rgb)); }
  .mini[data-game='gomoku'] circle[data-side='two'] { fill: rgb(var(--piece-light-rgb)); }
}
</style>
