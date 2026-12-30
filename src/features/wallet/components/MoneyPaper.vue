<script setup lang="ts">
// 填金額和留言：直接寫在紅包上，或寫在轉帳單上。
import { computed } from 'vue'
import { useI18n } from '@/core/i18n'
import type { Face } from '../composables/useWallet'
import { typedAmount } from '../logic/amount'
import SlipRoute from './SlipRoute.vue'
import SlipWaves from './SlipWaves.vue'

const amount = defineModel<string>('amount', { required: true })
const note = defineModel<string>('note', { required: true })
const props = defineProps<{ red: boolean; label: string; from: Face; to?: Face }>()
const { t } = useI18n()
const noteLabel = computed(() => t(props.red ? 'wallet.send.blessing' : 'wallet.send.memo'))
/** 位數多的時候字小一點，不會被切掉。 */
const size = computed(() => (amount.value.length > 7 ? 38 : 48))
</script>

<template>
  <div class="paper" :data-red="red || undefined" data-part="paper">
    <SlipWaves v-if="!red" class="waves" />
    <SlipRoute v-if="!red && to" :from="from" :to="to" :size="42" />
    <label class="amount">
      <span>{{ label }}</span>
      <span class="big" :style="{ fontSize: `${size}px` }"><input :value="amount" inputmode="decimal" enterkeyhint="done" placeholder="0.00" maxlength="9" :aria-label="label" @input="amount = typedAmount($event)"><i>{{ t('wallet.unit') }}</i></span>
    </label>
    <label class="note"><span>{{ noteLabel }}</span><input v-model="note" maxlength="60" enterkeyhint="done" :aria-label="noteLabel" :placeholder="t(red ? 'wallet.send.luckyNote' : 'wallet.send.memoHint')"></label>
  </div>
</template>

<style scoped>
@layer features {
  .paper { --ink: var(--slip-text); --soft: var(--slip-soft); --rule: rgb(var(--slip-line-rgb) / 0.4); position: relative; isolation: isolate; display: grid; grid-template-columns: minmax(0, 1fr); gap: 12px; padding: 18px 20px 16px; border-radius: 20px; overflow: hidden; background: linear-gradient(var(--slip-top) 6px, transparent 6px), var(--slip-paper); color: var(--ink); text-shadow: none; box-shadow: inset 0 0 0 1px rgb(var(--slip-line-rgb) / 0.22); }
  .waves { position: absolute; z-index: -1; top: 50%; left: 50%; width: 320px; height: 320px; translate: -50% -42%; color: var(--slip-top); opacity: 0.28; }
  [data-red] { --ink: var(--packet-ink); --soft: var(--packet-ink-soft); --rule: rgb(var(--packet-foil-rgb) / 0.55); padding-top: 22px; background: linear-gradient(160deg, var(--packet-top), var(--packet-body)); box-shadow: none; }
  /* 封口的弧線。 */
  [data-red]::before { content: ''; position: absolute; z-index: -1; inset: -150px -16% auto; height: 232px; border-radius: 50%; background: linear-gradient(transparent 40%, rgb(var(--packet-foil-rgb) / 0.2)); box-shadow: 0 1px 0 rgb(var(--packet-foil-rgb) / 0.5); }
  label { display: grid; gap: 2px; }
  label > span:first-child { font-size: 12.500px; color: var(--soft); }
  .amount { justify-items: center; }
  .big { max-width: 100%; display: flex; align-items: baseline; justify-content: center; gap: 6px; font-weight: 500; font-variant-numeric: tabular-nums; }
  input { min-width: 0; padding: 0; border: 0; background: none; outline: none; color: inherit; }
  .amount input { width: 100%; max-width: 100%; field-sizing: content; height: 62px; font: inherit; text-align: center; caret-color: currentColor; }
  input::placeholder { color: var(--soft); opacity: 0.6; }
  i { font-style: normal; font-size: 15px; font-weight: 400; color: var(--soft); }
  .note { grid-template-columns: auto minmax(0, 1fr); align-items: baseline; gap: 12px; border-bottom: 1px solid var(--rule); }
  .note:focus-within { border-color: var(--ink); }
  .note input { height: 44px; font: 400 18px/1.4 var(--hand-neat); }
  [data-red] .note input { color: var(--packet-gold); }
}
</style>
