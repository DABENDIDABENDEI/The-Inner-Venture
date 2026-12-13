<script setup lang="ts">
const model = defineModel<string>({ default: '' })
withDefaults(defineProps<{ label?: string; placeholder?: string; multiline?: boolean; rows?: number; type?: string }>(), {
  rows: 3, type: 'text',
})
</script>

<template>
  <label data-part="input" class="field">
    <span v-if="label" class="label">{{ label }}</span>
    <textarea v-if="multiline" v-model="model" class="control" :rows="rows" :placeholder="placeholder" />
    <input v-else v-model="model" class="control" :type="type" :placeholder="placeholder" />
  </label>
</template>

<style scoped>
@layer components {
  .field { display: flex; flex-direction: column; gap: 6px; }
  .label { font-size: 12px; letter-spacing: 1px; opacity: 0.85; }
  .control {
    width: 100%; min-height: 44px; padding: 10px 16px; border-radius: 22px; resize: none;
    border: 1px solid var(--glass-border); background: var(--ghost-bg); outline: none;
    font-size: 14px; line-height: 1.5; text-shadow: none;
  }
  textarea.control { border-radius: 18px; }
  .control::placeholder { color: var(--text-faint); }
  .control:focus { box-shadow: 0 0 12px var(--hairline); }
}
</style>
