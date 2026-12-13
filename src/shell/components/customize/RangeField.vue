<script setup lang="ts">
// 有標題和數值的滑桿。
const model = defineModel<number>({ required: true })
defineProps<{ label: string; min: number; max: number; step?: number; unit?: string }>()
</script>

<template>
  <label class="rf" data-part="range">
    <span class="top"><span>{{ label }}</span><span class="val">{{ model }}{{ unit }}</span></span>
    <input v-model.number="model" type="range" :min="min" :max="max" :step="step ?? 1">
  </label>
</template>

<style scoped>
@layer components {
  .rf { display: flex; flex-direction: column; gap: 4px; font-size: 11.5px; }
  .top { display: flex; justify-content: space-between; }
  .val { opacity: 0.8; }
  input { width: 100%; height: 20px; accent-color: #C8D7FF; }
}
</style>
