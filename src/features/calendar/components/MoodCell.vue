<script setup lang="ts">
// 日期格子：數字當鼻子，心情畫成眼睛和嘴；底色是經期階段；右上角小點是待辦，左上角是節日。
import { MOOD_FACES } from '../logic/moodFaces'
import type { Mood, Phase } from '../types'

defineProps<{
  day: number; mood?: Mood; phase: Phase; isToday?: boolean; isFuture?: boolean; selected?: boolean
  dots?: number; late?: boolean; festival?: boolean; label: string; as?: 'button' | 'span'
}>()
</script>

<template>
  <component
    :is="as ?? 'button'" :type="as === 'span' ? undefined : 'button'" data-part="mood-cell" class="cell"
    :data-phase="phase" :data-state="isToday ? 'today' : isFuture ? 'future' : undefined"
    :aria-pressed="as === 'span' ? undefined : selected" :aria-label="label" :class="{ selected }"
  >
    <svg v-if="mood" class="face" viewBox="0 0 41 48" aria-hidden="true"><path :d="MOOD_FACES[mood]" /></svg>
    <span class="num">{{ day }}</span>
    <i v-if="festival" class="festival" aria-hidden="true" />
    <span v-if="dots" class="dots" aria-hidden="true">
      <i v-for="i in Math.min(3, dots)" :key="i" :class="{ late }" />
    </span>
  </component>
</template>

<style scoped>
@layer features {
  .cell {
    position: relative; height: var(--cell-h, 48px); width: 100%; border-radius: 13px;
    background: rgb(var(--ink-rgb) / 0.07); border: 1px solid rgb(var(--ink-rgb) / 0.2);
  }
  .face { position: absolute; inset: 0; width: 100%; height: 100%; fill: none; stroke: currentColor; stroke-width: 1.6; stroke-linecap: round; stroke-linejoin: round; }
  .num { position: absolute; left: 0; right: 0; top: calc(50% - 9px); font-size: 15px; font-weight: var(--weight-regular); line-height: 18px; text-align: center; }
  .cell[data-state='future'] .num { opacity: 0.55; }
  .cell[data-phase='period'] { background: rgb(var(--rose-rgb) / 0.34); border-color: rgb(var(--rose-soft-rgb) / 0.75); }
  .cell[data-phase='predict'] { background: rgb(var(--rose-rgb) / 0.1); border: 1px dashed rgb(var(--rose-soft-rgb) / 0.75); }
  .cell[data-phase='fertile'] { background: rgb(var(--mint-rgb) / 0.26); border-color: rgb(var(--mint-rgb) / 0.6); }
  .cell[data-phase='ovu'] { background: rgb(var(--lemon-rgb) / 0.42); border-color: rgb(var(--lemon-rgb) / 0.9); box-shadow: 0 0 12px rgb(var(--lemon-rgb) / 0.6); }
  .cell[data-phase='luteal'] { background: rgb(var(--lilac-rgb) / 0.24); border-color: rgb(var(--lilac-rgb) / 0.5); }
  .cell[data-state='today'] { box-shadow: 0 0 0 2px var(--text), 0 0 14px var(--glass-border); }
  .selected { outline: 1.5px dashed rgb(var(--ink-rgb) / 0.9); outline-offset: 2px; }
  .festival { position: absolute; left: 4px; top: 4px; width: 5px; height: 5px; border-radius: 50%; background: rgb(var(--mint-rgb)); box-shadow: 0 0 5px rgb(var(--mint-rgb) / 0.9); }
  .dots { position: absolute; right: 4px; top: 4px; display: flex; gap: 2px; }
  .dots i { width: 5px; height: 5px; border-radius: 50%; background: rgb(var(--rose-rgb)); box-shadow: 0 0 5px rgb(var(--rose-rgb) / 0.9); }
  .dots i.late { background: rgb(var(--lemon-rgb)); box-shadow: 0 0 5px rgb(var(--lemon-rgb) / 0.9); }
}
</style>
