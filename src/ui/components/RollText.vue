<script setup lang="ts">
// 句子裡的數字變了，只有那個數字翻上來。其他字不動。
import { computed } from 'vue'

const props = defineProps<{ text: string }>()
const parts = computed(() => props.text.split(/(\d+)/).filter(Boolean))
</script>

<template>
  <span><span v-for="(part, i) in parts" :key="`${i}:${part}`" :class="{ roll: /\d/.test(part) }">{{ part }}</span></span>
</template>

<style scoped>
@layer components {
  @media (prefers-reduced-motion: no-preference) {
    .roll { display: inline-block; animation: roll 0.42s cubic-bezier(0.3, 1.5, 0.5, 1) backwards; }
    @keyframes roll { from { translate: 0 0.7em; opacity: 0; } }
  }
}
</style>
