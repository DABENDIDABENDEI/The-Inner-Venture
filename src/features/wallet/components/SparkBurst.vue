<script setup lang="ts">
// 拆開那一下往外散的光點。放在場景正中間，不擋點擊；系統設定減少動態時不顯示。
withDefaults(defineProps<{ n?: number }>(), { n: 18 })
const COLORS = ['--packet-gold', '--stick-rose', '--stick-lilac', '--stick-sky']
const at = (i: number, n: number): Record<string, string> => ({ '--turn': `${(360 / n) * i + (i % 3) * 7}deg`, '--far': `${120 + (i % 4) * 34}px`, '--wait': `${(i % 5) * 34}ms`, '--c': `var(${COLORS[i % COLORS.length]})` })
</script>

<template><span class="burst" aria-hidden="true"><i v-for="i in n" :key="i" :data-round="i % 3 === 0 || undefined" :style="at(i, n)" /></span></template>

<style scoped>
@layer features {
  .burst { position: absolute; top: 46%; left: 50%; pointer-events: none; display: none; }
  @media (prefers-reduced-motion: no-preference) {
    .burst { display: block; }
    i { position: absolute; width: 11px; height: 11px; margin: -5px; opacity: 0; background: var(--c); clip-path: polygon(50% 0, 61% 39%, 100% 50%, 61% 61%, 50% 100%, 39% 61%, 0 50%, 39% 39%); transform: rotate(var(--turn)) translateX(var(--far)); animation: fly 900ms var(--wait) cubic-bezier(0.1, 0.8, 0.3, 1); }
    [data-round] { width: 7px; height: 7px; clip-path: circle(); }
    @keyframes fly { 0% { transform: rotate(var(--turn)) translateX(20px) scale(0.4); opacity: 0; } 20% { opacity: 1; } 100% { transform: rotate(var(--turn)) translateX(var(--far)) scale(1); opacity: 0; } }
  }
}
</style>
