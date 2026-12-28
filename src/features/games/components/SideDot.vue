<script setup lang="ts">
// 一小顆棋，標出哪一邊是什麼顏色。
import type { BoardId, Side } from '../logic/boards'

defineProps<{ game: BoardId; side: Side }>()
</script>

<template><i class="dot" :class="game" :data-side="side > 0 ? 'one' : 'two'" aria-hidden="true" /></template>

<style scoped>
@layer features {
  .dot { display: inline-block; width: 11px; height: 11px; flex: none; border-radius: 50%; background: rgb(var(--ink)); box-shadow: 0 0 0 1px rgb(var(--ink-rgb) / 0.6); }
  .dot[data-side='one'] { --ink: var(--piece-one-rgb); }
  .dot[data-side='two'] { --ink: var(--piece-two-rgb); }
  .gomoku[data-side='one'], .xiangqi[data-side='two'] { --ink: var(--piece-dark-rgb); }
  .gomoku[data-side='two'] { --ink: var(--piece-light-rgb); }
}
</style>
