<script setup lang="ts">
// 選多少分鐘（或幾輪）：常用的直接點，也可以用加減或自己輸入。
import { computed, ref } from 'vue'
import { useI18n } from '@/core/i18n'
import { Icon } from '@/ui'
import { within } from '../logic/options'
import type { LIMITS } from '../types'

const model = defineModel<number>({ required: true })
const props = withDefaults(defineProps<{ label: string; of: keyof typeof LIMITS; picks?: readonly number[]; step?: number; unit?: string }>(), { picks: () => [], step: 5, unit: undefined })
const { t } = useI18n()
/** 正在打字時先不改，離開輸入框才收進範圍裡。 */
const typing = ref<string>()
const shown = computed(() => typing.value ?? String(model.value))
function typed(): void {
  const n = Number.parseInt(typing.value ?? '', 10)
  if (Number.isFinite(n)) model.value = within(props.of, n)
  typing.value = undefined
}
/** 加減會停在整數倍：25 → 30，27 → 30。 */
function move(by: 1 | -1): void {
  typed()
  const { step } = props
  model.value = within(props.of, by > 0 ? (Math.floor(model.value / step) + 1) * step : (Math.ceil(model.value / step) - 1) * step)
}
</script>

<template>
  <div class="pick" data-part="minute-pick" :data-of="of">
    <div class="head">
      <span>{{ label }}</span>
      <span class="steps">
        <button type="button" :aria-label="t('pomodoro.options.less', { name: label })" @click="move(-1)"><Icon name="minus" :size="16" /></button>
        <label class="num">
          <input :value="shown" type="text" inputmode="numeric" maxlength="3" :aria-label="label" @input="typing = ($event.target as HTMLInputElement).value" @blur="typed" @keydown.enter.prevent="typed">
          <small>{{ unit ?? t('pomodoro.options.unit') }}</small>
        </label>
        <button type="button" :aria-label="t('pomodoro.options.more', { name: label })" @click="move(1)"><Icon name="plus" :size="16" /></button>
      </span>
    </div>
    <div v-if="picks.length" class="chips">
      <button v-for="n in picks" :key="n" type="button" :aria-pressed="model === n" @click="model = n">{{ n }}</button>
    </div>
  </div>
</template>

<style scoped>
@layer features {
  .pick { display: flex; flex-direction: column; gap: 8px; font-size: 13.5px; }
  .head { min-height: 44px; display: flex; align-items: center; justify-content: space-between; gap: 10px; }
  .steps { flex: none; display: flex; align-items: center; border: 1px solid var(--ghost-border); border-radius: var(--radius-pill); background: var(--ghost-bg); }
  .steps button { width: 44px; height: 42px; display: grid; place-items: center; color: inherit; }
  .num { display: flex; align-items: baseline; justify-content: center; gap: 3px; min-width: 76px; }
  .num input { width: 3ch; padding: 0; border: 0; background: none; color: inherit; font-size: 20px; font-variant-numeric: tabular-nums; text-align: right; }
  .num input:focus { outline: none; }
  .steps:focus-within { border-color: currentColor; }
  small { font-size: 12px; opacity: 0.8; }
  .chips { display: grid; grid-auto-flow: column; grid-auto-columns: minmax(0, 1fr); gap: 8px; }
  .chips button { height: 38px; border: 1px solid var(--ghost-border); border-radius: var(--radius-pill); background: var(--ghost-bg); color: inherit; font-size: 14px; font-variant-numeric: tabular-nums; }
  .chips button[aria-pressed='true'] { background: var(--pill-bg); color: var(--pill-text); text-shadow: none; }
}
</style>
