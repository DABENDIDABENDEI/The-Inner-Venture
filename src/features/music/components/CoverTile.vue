<script setup lang="ts">
// 封面方塊／圓形。shape=disc 時是唱片樣子（外圈＋內圈＋封面）。
import { computed } from 'vue'
import { coverOf } from '../logic/covers'
const props = withDefaults(defineProps<{ cover: number; size?: number; shape?: 'square' | 'round' | 'disc' }>(), { size: 48, shape: 'square' })
const bg = computed(() => ({ background: coverOf(props.cover) }))
const box = computed(() => ({ width: `${props.size}px`, height: `${props.size}px` }))
</script>

<template>
  <span v-if="shape === 'disc'" class="disc" :style="box" aria-hidden="true" data-part="cover">
    <span class="mid"><span class="art" :style="bg" /></span>
  </span>
  <span v-else class="tile" :class="shape" :style="[box, bg]" aria-hidden="true" data-part="cover" />
</template>

<style scoped>
@layer features {
  .tile { flex: none; display: block; border: 1px solid rgb(var(--ink-rgb) / 0.6); box-shadow: 0 0 10px var(--hairline), 0 4px 12px rgb(var(--shadow-rgb) / 0.2); }
  .square { border-radius: 14px; }
  .round { border-radius: 50%; }
  .disc {
    flex: none; position: relative; border-radius: 50%; display: flex; align-items: center; justify-content: center;
    background: rgb(var(--line-rgb) / 0.1); box-shadow: 0 0 0 1px rgb(var(--line-rgb) / 0.35), 0 0 30px rgb(var(--halo-rgb) / 0.45);
  }
  .mid { width: 81%; height: 81%; border-radius: 50%; background: rgb(var(--well-rgb) / 0.6); box-shadow: inset 0 0 0 1px rgb(var(--line-rgb) / 0.2); display: flex; align-items: center; justify-content: center; }
  .art { width: 77%; height: 77%; border-radius: 50%; border: 1px solid rgb(var(--ink-rgb) / 0.7); box-shadow: 0 0 20px rgb(var(--halo-rgb) / 0.7); }
}
</style>
