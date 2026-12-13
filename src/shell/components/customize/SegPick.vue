<script setup lang="ts" generic="T extends string">
// 小小的分段選擇（例：漸層／純色）。
const model = defineModel<T>({ required: true })
defineProps<{ options: { v: T; label: string }[]; label: string; block?: boolean }>()
</script>

<template>
  <div class="seg" :class="{ block }" role="group" :aria-label="label" data-part="segment">
    <button
      v-for="o in options" :key="o.v" type="button" :aria-pressed="model === o.v" :data-state="model === o.v ? 'on' : 'off'" @click="model = o.v"
    >
      {{ o.label }}
    </button>
  </div>
</template>

<style scoped>
@layer components {
  .seg { display: flex; padding: 2px; gap: 2px; border: 1px solid var(--ghost-border); border-radius: 16px; }
  .block { display: grid; grid-template-columns: repeat(auto-fit, minmax(0, 1fr)); padding: 3px; border-radius: 18px; }
  button { height: 28px; padding: 0 12px; border-radius: 14px; font-size: 12px; color: inherit; }
  button[data-state='on'] { background: var(--pill-bg); color: var(--pill-text); font-weight: var(--weight-regular); text-shadow: none; }
}
</style>
