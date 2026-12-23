<script setup lang="ts" generic="T extends string">
// 單選膠囊（插入位置、插入身分）。可點選，也可用方向鍵切換。
import { nextTick } from 'vue'

const model = defineModel<T>({ required: true })
const props = defineProps<{ options: readonly { id: T; label: string }[]; label: string }>()

function move(d: number, ev: KeyboardEvent): void {
  const list = props.options
  const i = list.findIndex((o) => o.id === model.value)
  model.value = list[(i + d + list.length) % list.length].id
  const group = ev.currentTarget as HTMLElement
  void nextTick(() => group.querySelector<HTMLElement>('[aria-checked=true]')?.focus())
}
</script>

<template>
  <div
    class="pills" role="radiogroup" :aria-label="label"
    @keydown.right.prevent="move(1, $event)" @keydown.down.prevent="move(1, $event)"
    @keydown.left.prevent="move(-1, $event)" @keydown.up.prevent="move(-1, $event)"
  >
    <button
      v-for="o in options" :key="o.id" type="button" role="radio" class="pill"
      :aria-checked="model === o.id" :data-state="model === o.id ? 'on' : 'off'" :tabindex="model === o.id ? 0 : -1"
      @click="model = o.id"
    >{{ o.label }}</button>
  </div>
</template>

<style scoped>
@layer features {
  .pills { display: flex; flex-wrap: wrap; gap: 8px; }
  .pill {
    min-height: 36px; padding: 0 15px; border-radius: var(--radius-pill); font-size: 12.5px; letter-spacing: 0.5px;
    border: 1px solid var(--ghost-border); background: var(--ghost-bg); color: inherit; cursor: pointer; opacity: 0.86;
  }
  .pill[data-state='on'] {
    background: var(--pill-bg); color: var(--pill-text); text-shadow: none; box-shadow: var(--pill-glow);
    border-color: transparent; opacity: 1;
  }
  .pill:focus-visible { outline: 1.5px solid var(--accent); outline-offset: 2px; }
  @media (hover: hover) {
    .pill[data-state='off']:hover { opacity: 1; border-color: var(--text-faint); }
  }
}
</style>
