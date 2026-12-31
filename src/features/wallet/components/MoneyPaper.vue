<script setup lang="ts">
// 填金額和留言：直接寫在選好的包裝上。紅包下面是口袋和封口，轉帳是有扣子的錢包。
import { computed } from 'vue'
import { useI18n } from '@/core/i18n'
import type { Face } from '../composables/useWallet'
import { typedAmount } from '../logic/amount'
import type { Wrap } from '../types'
import EdgeLine from './art/EdgeLine.vue'
import SealArt from './art/SealArt.vue'
import PurseFrame from './PurseFrame.vue'
import SlipRoute from './SlipRoute.vue'
import WrapPatch from './WrapPatch.vue'

const amount = defineModel<string>('amount', { required: true })
const note = defineModel<string>('note', { required: true })
const props = defineProps<{ red: boolean; wrap: Wrap; label: string; from: Face; to?: Face }>()
const { t } = useI18n()
const noteLabel = computed(() => t(props.red ? 'wallet.send.blessing' : 'wallet.send.memo'))
/** 位數多的時候字小一點，不會被切掉。 */
const size = computed(() => (amount.value.length > 7 ? 38 : 48))
</script>

<template>
  <component :is="red ? WrapPatch : PurseFrame" class="paper" :wrap="wrap" :tint="red ? 'red' : 'transfer'" v-bind="red ? { ground: 'page', gap: 7 } : {}" :data-red="red || undefined" data-part="paper">
    <div class="fill">
      <SlipRoute v-if="!red && to" class="who" :from="from" :to="to" :size="40" />
      <label class="amount">
        <span>{{ label }}</span>
        <span class="big" :style="{ fontSize: `${size}px` }"><input :value="amount" inputmode="decimal" enterkeyhint="done" placeholder="0.00" maxlength="9" :aria-label="label" @input="amount = typedAmount($event)"><i>{{ t('wallet.unit') }}</i></span>
      </label>
      <label class="note"><span>{{ noteLabel }}</span><input v-model="note" maxlength="60" enterkeyhint="done" :aria-label="noteLabel" :placeholder="t(red ? 'wallet.send.luckyNote' : 'wallet.send.memoHint')"></label>
    </div>
    <div v-if="red" class="pocket" aria-hidden="true"><EdgeLine :gap="5" /><svg viewBox="0 0 100 100"><SealArt :wrap="wrap" /></svg></div>
  </component>
</template>

<style scoped>
@layer features {
  .paper { margin-inline: 3px 6px; font-family: var(--font-round); font-weight: 700; }
  .fill { display: grid; grid-template-columns: minmax(0, 1fr); gap: 6px; }
  [data-red] > .fill { padding: 18px 20px 44px; }
  .who { margin: -6px 0 -2px; }
  label { display: grid; gap: 2px; }
  label > span:first-child { font-size: 13px; color: var(--w-soft); }
  .amount { justify-items: center; }
  .big { max-width: 100%; display: flex; align-items: baseline; justify-content: center; gap: 6px; color: var(--tint-act); font-variant-numeric: tabular-nums; }
  input { min-width: 0; padding: 0; border: 0; background: none; outline: none; color: inherit; }
  .amount input { width: 100%; max-width: 100%; field-sizing: content; height: 56px; font: inherit; text-align: center; caret-color: currentColor; }
  input::placeholder { color: inherit; opacity: 0.4; }
  i { font-style: normal; font-size: 21px; color: var(--w-text); }
  .note { grid-template-columns: auto minmax(0, 1fr); align-items: center; gap: 12px; padding: 0 13px; border: 2px dashed color-mix(in srgb, var(--w-soft) 45%, transparent); border-radius: min(var(--w-r), 14px); }
  .note:focus-within { border-color: var(--tint-act); }
  .note input { height: 44px; font: inherit; font-size: 16px; }
  .note input::placeholder { color: var(--w-soft); opacity: 0.8; }
  /* 紅包的口袋。 */
  .pocket { --r: var(--w-r); --seam: var(--w-thread); position: relative; height: 54px; margin: 0; border: var(--w-rim) solid var(--w-line); border-radius: 0 0 var(--w-r) var(--w-r); background: var(--w-weave), var(--tint); }
  .pocket > svg:last-child { position: absolute; left: 50%; top: 0; width: 62px; height: 62px; translate: -50% -38%; overflow: visible; }
}
</style>
