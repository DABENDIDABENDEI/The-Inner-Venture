<script setup lang="ts">
// 棋盤和棋子。按下去會標出最近的格子，按著可以移動，放開才算；也可以用方向鍵和 Enter。
import { computed, ref } from 'vue'
import { useI18n } from '@/core/i18n'
import { RULES, type BoardId, type PieceNow, type Side } from '../logic/boards'
import { pieceFace } from '../logic/moments'
import BoardArt from './BoardArt.vue'

const props = defineProps<{
  game: BoardId; pieces: PieceNow[]; flip: boolean; active: boolean; label: string
  /** 上一步從哪裡到哪裡；可以走的位置；拿起來的棋；被將軍的將。 */
  last: number[]; targets: number[]; picked?: number; alarm?: number
  /** 連成五個的那幾顆。 */
  won: number[]
  /** 你是哪一邊：放棋時顯示預覽的顏色。 */
  mine: Side
}>()
const emit = defineEmits<{ tap: [cell: number] }>()
const { t } = useI18n()
const el = ref<HTMLElement>()
const aim = ref<number>()
const cursor = ref<number>()
const layout = computed(() => RULES[props.game].layout)
const spots = computed(() => layout.value.spots.map(({ x, y }) => (props.flip ? { x: layout.value.w - x, y: layout.value.h - y } : { x, y })))
const place = (cell: number): Record<string, string> => ({ left: `${(spots.value[cell].x / layout.value.w) * 100}%`, top: `${(spots.value[cell].y / layout.value.h) * 100}%` })
const ghost = computed(() => (props.game === 'gomoku' && props.active && aim.value !== undefined && !props.pieces.some((p) => p.cell === aim.value) ? aim.value : undefined))
const face = (p: PieceNow): string => (props.game === 'xiangqi' || props.game === 'jungle' ? pieceFace(props.game, p.kind, p.side) : '')
const sideName = (side: Side): string => (side > 0 ? 'one' : 'two')

function cellAt(e: PointerEvent): number | undefined {
  const box = el.value!.getBoundingClientRect()
  const x = ((e.clientX - box.left) / box.width) * layout.value.w
  const y = ((e.clientY - box.top) / box.height) * layout.value.h
  const far = spots.value.map((s) => Math.hypot(s.x - x, s.y - y))
  const near = far.indexOf(Math.min(...far))
  return far[near] < 0.8 ? near : undefined
}
function down(e: PointerEvent): void {
  if (!props.active || !e.isPrimary || e.button) return
  el.value?.setPointerCapture?.(e.pointerId)
  aim.value = cellAt(e)
}
function up(e: PointerEvent): void {
  if (aim.value === undefined) return
  const cell = cellAt(e)
  aim.value = undefined
  if (cell !== undefined) { cursor.value = undefined; emit('tap', cell) }
}
const ARROWS: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }
/** 那個方向上最近的格子；偏掉的算遠一點。 */
function step([dx, dy]: [number, number]): void {
  const here = spots.value[cursor.value ?? props.last.at(-1) ?? Math.floor(spots.value.length / 2)]
  const cost = spots.value.map((s) => {
    const ahead = (s.x - here.x) * dx + (s.y - here.y) * dy
    return ahead < 0.3 ? Infinity : ahead + Math.abs((s.x - here.x) * dy + (s.y - here.y) * dx) * 2
  })
  const best = Math.min(...cost)
  if (best < Infinity) cursor.value = cost.indexOf(best)
}
function onKey(e: KeyboardEvent): void {
  if (ARROWS[e.key]) step(ARROWS[e.key])
  else if ((e.key === 'Enter' || e.key === ' ') && cursor.value !== undefined && props.active) emit('tap', cursor.value)
  else return
  e.preventDefault()
}
const spoken = computed(() => {
  if (cursor.value === undefined) return ''
  const p = props.pieces.find((x) => x.cell === cursor.value)
  const { x, y } = spots.value[cursor.value]
  return t('games.board.cell', { x: Math.ceil(x), y: Math.round(y + 0.4), piece: p ? pieceFace(props.game, p.kind, p.side) : t('games.board.empty') })
})
</script>

<template>
  <div
    ref="el" class="board" :class="game" data-part="board" :data-active="active || undefined" data-gesture-lock role="group" tabindex="0" :aria-label="label"
    :style="{ '--w': layout.w, '--h': layout.h }" @pointerdown="down" @pointermove="aim !== undefined && (aim = cellAt($event) ?? aim)" @pointerup="up" @pointercancel="aim = undefined" @keydown="onKey"
  >
    <BoardArt :game="game" :flip="flip" />
    <i v-for="cell in last" :key="`l${cell}`" class="mark last" :style="place(cell)" />
    <TransitionGroup name="piece">
      <span
        v-for="p in pieces" :key="p.id" class="piece" :data-side="sideName(p.side)" :data-cell="p.cell" :data-kind="p.kind" :data-picked="p.cell === picked || undefined"
        :data-last="p.cell === last.at(-1) || undefined" :data-alarm="p.cell === alarm || undefined" :data-won="won.includes(p.cell) || undefined" :style="place(p.cell)"
      >{{ face(p) }}</span>
    </TransitionGroup>
    <i v-for="cell in targets" :key="`t${cell}`" class="mark target" :data-cell="cell" :data-take="pieces.some((p) => p.cell === cell) || undefined" :style="place(cell)" />
    <span v-if="ghost !== undefined" class="piece ghost" :data-side="sideName(mine)" :style="place(ghost)" />
    <template v-if="ghost !== undefined"><i class="cross x" :style="{ top: place(ghost).top }" /><i class="cross y" :style="{ left: place(ghost).left }" /></template>
    <i v-if="cursor !== undefined" class="mark cursor" :style="place(cursor)" />
    <span class="sr" aria-live="polite">{{ spoken }}</span>
  </div>
</template>

<style scoped>
@layer features {
  /* --w、--h 是棋盤幾格寬、幾格高；裡面的一格 = 100cqw / --w。 */
  .board {
    position: relative; width: min(100cqw, 100cqh * var(--w) / var(--h)); aspect-ratio: var(--w) / var(--h); container-type: inline-size;
    border-radius: 14px; border: 1px solid var(--glass-border); background: var(--glass-bg); text-shadow: none;
    touch-action: none; user-select: none; -webkit-user-select: none; -webkit-touch-callout: none;
  }
  .board:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
  .board[data-active] { cursor: pointer; }
  .checkers { border-color: transparent; background: none; }
  .jungle { border-radius: 3px; }
  .piece, .mark {
    position: absolute; width: calc(100cqw / var(--w) * 0.86); aspect-ratio: 1; border-radius: 50%; translate: -50% -50%; pointer-events: none;
  }
  .piece {
    z-index: 1; display: flex; align-items: center; justify-content: center; line-height: 1; font-weight: var(--weight-medium);
    background: var(--piece-face); color: rgb(var(--piece-ink-rgb)); box-shadow: 0 1px 3px rgb(var(--shadow-rgb) / 0.4), inset 0 0 0 1px rgb(var(--piece-ink-rgb) / 0.25);
    transition: left 0.28s ease, top 0.28s ease, scale 0.15s ease;
  }
  .piece[data-side='one'] { --piece-ink-rgb: var(--piece-one-rgb); }
  .piece[data-side='two'] { --piece-ink-rgb: var(--piece-dark-rgb); }
  .piece[data-picked] { z-index: 3; scale: 1.14; box-shadow: 0 0 0 2px var(--accent), 0 4px 10px rgb(var(--shadow-rgb) / 0.4); }
  .piece[data-alarm] { box-shadow: 0 0 0 2px var(--danger), 0 0 12px var(--danger); }
  .piece-enter-from { scale: 1.5; opacity: 0; }
  .piece-enter-active { transition: scale 0.18s ease, opacity 0.18s ease; }
  .piece-leave-active { transition: opacity 0.2s ease 0.12s; }
  .piece-leave-to { opacity: 0; }

  .xiangqi .piece, .jungle .piece { font-size: calc(100cqw / var(--w) * 0.5); }
  .xiangqi .piece::before { content: ''; position: absolute; inset: 7%; border-radius: 50%; border: 1px solid rgb(var(--piece-ink-rgb) / 0.55); }
  .jungle .piece { width: calc(100cqw / var(--w) * 0.8); color: var(--piece-face); background: rgb(var(--piece-ink-rgb)); }
  .jungle .piece[data-side='two'] { --piece-ink-rgb: var(--piece-two-rgb); }
  .gomoku .piece { width: calc(100cqw / var(--w) * 0.9); box-shadow: 0 1px 2px rgb(var(--shadow-rgb) / 0.45), inset 0 0 0 1px rgb(var(--piece-dark-rgb) / 0.5); }
  .gomoku .piece[data-side='one'] { background: radial-gradient(circle at 34% 28%, rgb(var(--piece-light-rgb) / 0.5), transparent 58%), rgb(var(--piece-dark-rgb)); box-shadow: 0 1px 2px rgb(var(--shadow-rgb) / 0.45), inset 0 0 0 1px rgb(var(--piece-light-rgb) / 0.45); }
  .gomoku .piece[data-last]::after { content: ''; width: 30%; aspect-ratio: 1; border-radius: 50%; background: rgb(var(--piece-one-rgb)); }
  .gomoku .piece[data-won] { box-shadow: 0 0 0 2px var(--accent), 0 0 10px var(--accent); }
  .checkers .piece { width: calc(100cqw / var(--w) * 0.76); background: rgb(var(--piece-ink-rgb)); }
  .checkers .piece[data-side='two'] { --piece-ink-rgb: var(--piece-two-rgb); }

  .last { border-radius: 24%; background: var(--accent-soft); box-shadow: inset 0 0 0 1px var(--accent); width: calc(100cqw / var(--w) * 0.96); }
  .gomoku .last { display: none; }
  .checkers .last { border-radius: 50%; }
  .target { z-index: 2; width: calc(100cqw / var(--w) * 0.3); background: var(--accent); box-shadow: 0 0 0 1px var(--piece-face); }
  .target[data-take] { width: calc(100cqw / var(--w) * 0.96); background: none; box-shadow: 0 0 0 2px var(--accent); }
  .cursor { z-index: 4; border-radius: 24%; box-shadow: 0 0 0 2px var(--accent); }
  .board:not(:focus-visible) .cursor { display: none; }
  .ghost { opacity: 0.6; }
  .cross { position: absolute; background: var(--accent); pointer-events: none; }
  .x { left: 0; right: 0; height: 1px; }
  .y { top: 0; bottom: 0; width: 1px; }
  .sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
  @media (prefers-reduced-motion: reduce) { .piece, .piece-enter-active, .piece-leave-active { transition: none; } }
}
</style>
