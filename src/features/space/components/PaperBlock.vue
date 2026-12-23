<script setup lang="ts">
// 彩色底的大字：平塗一個顏色，淡淡的，字的顏色跟著主題。發動態時的預覽、動態、格子牆都用這一塊。
import type { Paper } from '../types'

defineProps<{ paper: Paper; text?: string; size?: 'tile' }>()
</script>

<template>
  <div class="paper" :data-paper="paper" :data-size="size" :class="{ long: (text?.length ?? 0) > 60 }"><slot><p>{{ text }}</p></slot></div>
</template>

<style scoped>
@layer features {
  .paper {
    --tint: var(--paper-rose-rgb);
    position: relative; min-height: 120px; display: grid; align-items: center; padding: 24px 20px; overflow: hidden; background: linear-gradient(rgb(var(--tint) / var(--tint-fill)) 0 100%), var(--under, transparent);
    font-size: 19px; line-height: 1.65; letter-spacing: 0.3px; text-shadow: none; white-space: pre-wrap; overflow-wrap: anywhere;
  }
  .long { font-size: 17px; }
  [data-paper='lemon'] { --tint: var(--paper-lemon-rgb); --under: var(--lemon-under); }
  [data-paper='mint'] { --tint: var(--paper-mint-rgb); }
  [data-paper='lilac'] { --tint: var(--paper-lilac-rgb); }
  [data-paper='night'] { background: rgb(var(--paper-ink-rgb)); color: rgb(var(--paper-base-rgb) / 0.92); }
  [data-size='tile'] { height: 100%; min-height: 0; padding: 10px; font-size: 12px; line-height: 1.5; letter-spacing: 0; }
  [data-size='tile'] p { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 4; overflow: hidden; }
}
</style>
