<script setup lang="ts">
// 幾個常用金額，點了直接填上。
const model = defineModel<string>({ required: true })
defineProps<{ amounts: string[] }>()
</script>

<template>
  <div class="quick"><button v-for="n in amounts" :key="n" type="button" :aria-pressed="model === n" @click="model = n">{{ n }}</button></div>
</template>

<style scoped>
@layer features {
  .quick { display: flex; flex-wrap: wrap; gap: 8px; }
  button { min-width: 58px; height: 36px; padding: 0 14px; border: 1px solid var(--ghost-border); border-radius: var(--radius-pill); background: var(--ghost-bg); font-size: 13px; font-variant-numeric: tabular-nums; }
  button[aria-pressed='true'] { background: var(--pill-bg); color: var(--pill-text); border-color: transparent; text-shadow: none; }
}
</style>
