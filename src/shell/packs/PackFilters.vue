<script setup lang="ts">
// 手寫線稿夜間用的濾鏡：黑線變米白，黃色不變。ink.css 用 filter: url(#ink-night) 套到圖上。
const MATRIX = '0 0 0 0 0.96  0 -0.2 0 0 0.97  -0.75 0 0 0 1.03  0 0 0 1 0'
</script>

<template>
  <svg width="0" height="0" class="defs" aria-hidden="true">
    <filter id="ink-night" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" :values="MATRIX" /></filter>
  </svg>
</template>

<style scoped>
@layer components {
  .defs { position: absolute; pointer-events: none; }
}
</style>
