<script setup lang="ts" generic="T extends string | number">
// 一排可以換行的選項。multiple 時可以選好幾個，否則選一個；clearable 再點一次就取消。
const props = defineProps<{ options: { v: T; label: string }[]; label: string; picked: T[]; multiple?: boolean; clearable?: boolean }>()
const emit = defineEmits<{ change: [T[]] }>()
function pick(v: T): void {
  const on = props.picked.includes(v)
  if (props.multiple) emit('change', on ? props.picked.filter((x) => x !== v) : [...props.picked, v])
  else if (!on) emit('change', [v])
  else if (props.clearable) emit('change', [])
}
</script>

<template>
  <div class="pick" role="group" :aria-label="label">
    <span class="label" aria-hidden="true">{{ label }}</span>
    <div class="chips">
      <button v-for="o in options" :key="o.v" type="button" class="chip" :aria-pressed="picked.includes(o.v)" @click="pick(o.v)">{{ o.label }}</button>
    </div>
  </div>
</template>

<style scoped>
@layer features {
  .pick { display: flex; flex-direction: column; gap: 6px; }
  .label { font-size: 12px; opacity: 0.8; }
  .chips { display: flex; flex-wrap: wrap; gap: 6px; }
  .chip { min-height: 36px; padding: 0 14px; border-radius: 18px; font-size: 13px; color: inherit; border: 1px solid var(--ghost-border); background: var(--ghost-bg); }
  .chip[aria-pressed='true'] { background: var(--pill-bg); color: var(--pill-text); text-shadow: none; border-color: transparent; }
}
</style>
