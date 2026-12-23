<script setup lang="ts">
// 數字欄位：可直接鍵入，也可按兩側按鈕或上下鍵加減（按住 Shift 一次 10）。離開欄位時夾回範圍內。
import { ref, watch } from 'vue'
import { useI18n } from '@/core/i18n'

const model = defineModel<number>({ required: true })
const props = withDefaults(defineProps<{ label: string; min?: number; max?: number; unit?: string }>(), { min: 0, max: 9999 })
const { t } = useI18n()
const text = ref(String(model.value))
watch(model, (v) => { text.value = String(v) })

function clamp(n: number): number {
  return Math.min(props.max, Math.max(props.min, Math.round(n)))
}
function onInput(ev: Event): void {
  const el = ev.target as HTMLInputElement
  const clean = el.value.replace(/\D/g, '').slice(0, String(props.max).length)
  el.value = clean
  text.value = clean
  const n = Number(clean)
  if (clean && n >= props.min && n <= props.max) model.value = n
}
function commit(): void {
  const next = text.value ? clamp(Number(text.value)) : model.value
  model.value = next
  text.value = String(next)
}
function step(d: number, ev?: KeyboardEvent): void {
  model.value = clamp(model.value + (ev?.shiftKey ? d * 10 : d))
}
</script>

<template>
  <div class="stepper" role="group" :aria-label="label">
    <button type="button" class="step" :aria-label="t('worldbook.less', { name: label })" :disabled="model <= min" @click="step(-1)">−</button>
    <span class="box">
      <input
        :value="text" class="num" :class="{ tight: unit }" :style="{ width: String(max).length + 1.5 + 'ch' }" inputmode="numeric" autocomplete="off" :aria-label="label"
        @input="onInput" @blur="commit" @keydown.enter="commit"
        @keydown.up.prevent="step(1, $event)" @keydown.down.prevent="step(-1, $event)"
      />
      <span v-if="unit" class="unit" aria-hidden="true">{{ unit }}</span>
    </span>
    <button type="button" class="step" :aria-label="t('worldbook.more', { name: label })" :disabled="model >= max" @click="step(1)">+</button>
  </div>
</template>

<style scoped>
@layer features {
  .stepper {
    display: inline-flex; align-items: center; gap: 2px; max-width: 100%; padding: 3px;
    border: 1px solid var(--glass-border); border-radius: var(--radius-pill); background: var(--ghost-bg);
  }
  .stepper:focus-within { box-shadow: 0 0 12px var(--hairline); }
  .step {
    flex: none; width: 36px; height: 36px; border-radius: 50%; font-size: 18px; line-height: 1;
    color: inherit; cursor: pointer;
  }
  .step:disabled { opacity: 0.3; cursor: default; }
  .step:active:not(:disabled) { background: var(--accent-soft); }
  .step:focus-visible { outline: 1.5px solid var(--accent); outline-offset: -2px; }
  .box { display: inline-flex; align-items: baseline; justify-content: center; gap: 2px; min-width: 0; }
  .num {
    min-width: 0; height: 36px; padding: 0; border: 0; outline: none; background: none;
    text-align: center; font-size: 15px; font-variant-numeric: tabular-nums; color: inherit; text-shadow: none;
  }
  .num.tight { text-align: end; }
  .unit { font-size: 12px; opacity: 0.7; padding-right: 4px; }
  @media (hover: hover) {
    .step:hover:not(:disabled) { background: var(--accent-soft); }
  }
}
</style>
