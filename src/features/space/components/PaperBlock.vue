<script setup lang="ts">
// 彩色底的大字。發動態時的預覽、動態、格子牆都用這一塊。
import type { Paper } from '../types'

defineProps<{ paper: Paper; text?: string; size?: 'tile' }>()
</script>

<template>
  <div class="paper" :data-paper="paper" :data-size="size" :class="{ long: (text?.length ?? 0) > 60 }"><slot><p>{{ text }}</p></slot></div>
</template>

<style scoped>
@layer features {
  .paper {
    --tint: var(--paper-rose-rgb); --mix: var(--paper-lilac-rgb); --under: var(--paper-base-rgb); --words: var(--paper-ink-rgb);
    position: relative; min-height: 200px; display: grid; place-items: center; padding: 34px 30px; overflow: hidden;
    background: radial-gradient(circle at 12% 0%, rgb(var(--tint) / 0.95), transparent 70%), radial-gradient(circle at 100% 100%, rgb(var(--mix) / 0.9), transparent 72%), rgb(var(--under));
    color: rgb(var(--words)); text-align: center; font-size: 21px; line-height: 1.6; letter-spacing: 0.5px; text-shadow: none; white-space: pre-wrap; overflow-wrap: anywhere;
  }
  .paper p { max-width: 20em; }
  .long { font-size: 17px; }
  [data-paper='lemon'] { --tint: var(--paper-lemon-rgb); --mix: var(--paper-rose-rgb); }
  [data-paper='mint'] { --tint: var(--paper-mint-rgb); --mix: var(--paper-lemon-rgb); }
  [data-paper='lilac'] { --tint: var(--paper-lilac-rgb); --mix: var(--paper-mint-rgb); }
  [data-paper='night'] { --tint: var(--paper-lilac-rgb); --mix: var(--paper-rose-rgb); --under: var(--paper-ink-rgb); --words: var(--paper-base-rgb); background: radial-gradient(circle at 12% 0%, rgb(var(--tint) / 0.42), transparent 66%), radial-gradient(circle at 100% 100%, rgb(var(--mix) / 0.26), transparent 60%), rgb(var(--under)); }
  [data-size='tile'] { height: 100%; min-height: 0; padding: 10px; font-size: 12px; line-height: 1.5; letter-spacing: 0; }
  [data-size='tile'] p { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 4; overflow: hidden; }
}
</style>
