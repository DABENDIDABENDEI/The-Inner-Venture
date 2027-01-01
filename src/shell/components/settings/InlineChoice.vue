<script setup lang="ts">
const value = defineModel<string>({ required: true })
defineProps<{ title: string; options: { id: string; label: string }[] }>()
</script>

<template>
  <div class="choices" role="group" :aria-label="title">
    <button v-for="item in options" :key="item.id" type="button" :aria-pressed="value === item.id" @click="value = item.id">
      {{ item.label }}
    </button>
  </div>
</template>

<style scoped>
@layer components {
  .choices { display: flex; background: var(--ghost-bg); border-radius: 14px; padding: 3px; }
  button { flex: 1 0 auto; min-width: 54px; padding: 0 13px; height: 36px; border-radius: 11px; font-size: 14px; white-space: nowrap; }
  button:hover { background: var(--hairline); }
  button[aria-pressed='true'] { background: var(--pill-bg); color: var(--pill-text); font-weight: 600; }
  @container (max-width: 380px) {
    button { min-width: 41px; padding: 0 8px; font-size: 13px; }
  }
}
</style>
