<script setup lang="ts">
// 一方吃掉的棋，疊成一排，大的在前面。
import { labeled } from '@/core/i18n'
import { computed } from 'vue'
import type { BoardId, Side } from '../logic/boards'
import { pieceFace } from '../logic/moments'

const props = defineProps<{ game: BoardId; pieces: number[]; label: string }>()
const RANK = [0, 9, 3, 4, 6, 8, 7, 1]
const rank = (v: number): number => (props.game === 'xiangqi' ? RANK[Math.abs(v)] : Math.abs(v))
const list = computed(() => props.pieces.filter(Boolean).sort((a, b) => rank(b) - rank(a)).map((v) => ({ side: v > 0 ? 'one' : 'two', text: pieceFace(props.game, Math.abs(v), Math.sign(v) as Side) })))
</script>

<template>
  <div v-if="list.length" class="taken" :class="game" role="img" :aria-label="labeled(label, list.map((p) => p.text).join(' '))">
    <span v-for="(p, i) in list" :key="i" class="one" :data-side="p.side">{{ p.text }}</span>
  </div>
</template>

<style scoped>
@layer features {
  .taken { flex: 1; min-width: 0; display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 2px 0; padding-inline-start: 6px; }
  .one {
    --ink: var(--piece-dark-rgb);
    width: 20px; height: 20px; margin-inline-start: -2px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 11px; line-height: 1; text-shadow: none;
    background: var(--piece-face); color: rgb(var(--ink)); box-shadow: 0 0 0 1px rgb(var(--ink) / 0.5);
  }
  .one[data-side='one'] { --ink: var(--piece-one-rgb); }
  .jungle > .one { background: rgb(var(--ink)); color: var(--piece-face); box-shadow: 0 0 0 1px var(--piece-face); }
  .jungle > .one[data-side='two'] { --ink: var(--piece-two-rgb); }
}
</style>
