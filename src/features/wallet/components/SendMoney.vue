<script setup lang="ts">
// 紅包和轉帳要填的。群紅包多了幾個、怎麼分。
import { computed } from 'vue'
import type { TalkPerson } from '@/core/feature'
import { useI18n } from '@/core/i18n'
import { RangeField, SegPick } from '@/ui'
import type { Sender } from '../composables/useSend'
import type { Face } from '../composables/useWallet'
import MoneyPaper from './MoneyPaper.vue'
import PeopleRow from './PeopleRow.vue'
import QuickAmounts from './QuickAmounts.vue'
import WrapPick from './WrapPick.vue'

const props = defineProps<{ sender: Sender; people: TalkPerson[]; group: boolean; me: Face }>()
const { t } = useI18n()
const s = props.sender
const red = computed(() => s.kind.value === 'red')
const who = computed({ get: () => s.to.value, set: (v) => { s.draft.to = v } })
const parts = computed({ get: () => s.parts.value, set: (v) => { s.draft.parts = v } })
const QUICK = { red: ['5.20', '13.14', '52', '66', '520'], transfer: ['50', '100', '200', '520', '1314'] }
</script>

<template>
  <div class="money">
    <PeopleRow v-if="group" v-model="who" :people="people" :all="red" />
    <div class="write">
      <MoneyPaper v-model:amount="s.draft.amount" v-model:note="s.draft.note" :red="red" :wrap="s.draft.wrap" :label="t(s.all.value ? 'wallet.send.total' : 'wallet.send.amount')" :from="me" :to="people.find((p) => p.id === s.to.value)" />
      <QuickAmounts v-model="s.draft.amount" :amounts="QUICK[red ? 'red' : 'transfer']" />
    </div>
    <WrapPick v-model="s.draft.wrap" :kind="red ? 'red' : 'transfer'" />
    <template v-if="s.all.value">
      <RangeField v-if="people.length > 1" v-model="parts" :label="t('wallet.send.each')" :min="1" :max="people.length" :unit="t('wallet.send.piece')" />
      <SegPick v-model="s.draft.split" block :label="t('wallet.send.way')" :options="[{ v: 'luck', label: t('wallet.send.luck') }, { v: 'even', label: t('wallet.send.even') }]" />
    </template>
  </div>
</template>

<style scoped>
@layer features {
  .money { display: grid; grid-template-columns: minmax(0, 1fr); gap: 18px; }
  .write { display: grid; grid-template-columns: minmax(0, 1fr); gap: 16px; }
}
</style>
