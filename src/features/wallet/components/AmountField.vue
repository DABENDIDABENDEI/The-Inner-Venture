<script setup lang="ts">
// 大大的金額輸入，下面幾個常用數字。
import { useI18n } from '@/core/i18n'
import { typedAmount } from '../logic/amount'
import QuickAmounts from './QuickAmounts.vue'

const model = defineModel<string>({ required: true })
defineProps<{ label: string; quick?: string[] }>()
const { t } = useI18n()
</script>

<template>
  <div class="amount" data-part="amount">
    <label><span>{{ label }}</span><span class="big"><input :value="model" inputmode="decimal" enterkeyhint="done" placeholder="0.00" maxlength="9" :aria-label="label" @input="model = typedAmount($event)"><i>{{ t('wallet.unit') }}</i></span></label>
    <QuickAmounts v-if="quick" v-model="model" :amounts="quick" />
  </div>
</template>

<style scoped>
@layer features {
  .amount, label { grid-template-columns: minmax(0, 1fr); }
  .amount { display: grid; gap: 12px; }
  label { display: grid; gap: 2px; font-size: 12.500px; color: var(--text-soft); }
  .big { display: flex; align-items: baseline; gap: 8px; border-bottom: 1px solid var(--ghost-border); color: var(--text); }
  .big:focus-within { border-color: var(--accent); }
  input { flex: 1; min-width: 0; height: 58px; padding: 0; border: 0; background: none; outline: none; color: inherit; font-size: 38px; font-weight: 500; font-variant-numeric: tabular-nums; }
  input::placeholder { color: var(--text-soft); opacity: 0.55; }
  i { font-style: normal; font-size: 15px; }
}
</style>
