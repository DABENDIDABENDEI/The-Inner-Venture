<script setup lang="ts">
// 轉帳單底下的防偽花紋：同一圈花瓣轉幾個角度疊起來。只是裝飾，顏色跟著文字顏色。
import { ROSETTE, TURNS } from '../logic/slip'
</script>

<template>
  <svg viewBox="0 0 100 100" aria-hidden="true"><g v-for="(d, k) in ROSETTE" :key="k"><path v-for="a in TURNS" :key="a" :d="d" :transform="`rotate(${a} 50 50)`" /></g></svg>
</template>

<style scoped>
@layer features { svg { display: block; pointer-events: none; fill: none; stroke: currentColor; stroke-width: 0.35; } }
</style>
