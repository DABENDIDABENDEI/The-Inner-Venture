<script setup lang="ts">
// 充值：虛擬的餘額，選了就加。
import { computed, ref } from 'vue'
import { useI18n } from '@/core/i18n'
import { BottomSheet, GlassButton, showToast } from '@/ui'
import { MOST } from '../composables/useSend'
import { readCents, yuan } from '../logic/deals'
import { walletRepo } from '../logic/flow'
import AmountField from './AmountField.vue'

const open = defineModel<boolean>('open', { required: true })
const { t } = useI18n()
const amount = ref('')
const cents = computed(() => readCents(amount.value))
async function add(): Promise<void> {
  if (!cents.value) return
  const got = cents.value
  open.value = false
  amount.value = ''
  await (await walletRepo()).log({ who: 'me', kind: 'top', cents: got })
  showToast(t('wallet.topUp.done', { n: yuan(got) }))
}
</script>

<template>
  <BottomSheet v-model:open="open" :title="t('wallet.topUp.title')">
    <div class="top">
      <AmountField v-model="amount" :label="t('wallet.topUp.amount')" :quick="['100', '500', '1000', '5000']" />
      <p>{{ t('wallet.topUp.hint') }}</p>
    </div>
    <template #actions><GlassButton size="lg" block data-act="add" :disabled="!cents || cents > MOST" @click="add">{{ t('wallet.topUp.title') }}</GlassButton></template>
  </BottomSheet>
</template>

<style scoped>
@layer features {
  .top { display: grid; grid-template-columns: minmax(0, 1fr); gap: 14px; padding: 4px 0 12px; }
  p { font-size: 12.500px; color: var(--text-soft); }
}
</style>
