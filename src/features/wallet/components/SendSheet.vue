<script setup lang="ts">
// 「＋」裡的「紅包禮物」：發紅包、轉帳、送禮物都在這一個抽屜。
import { computed, ref, watch } from 'vue'
import type { ChatLinkContext, ShareCard, TalkPerson } from '@/core/feature'
import { useI18n } from '@/core/i18n'
import { BottomSheet, GlassButton, SegmentTabs } from '@/ui'
import { useSend } from '../composables/useSend'
import { useWallet } from '../composables/useWallet'
import { yuan } from '../logic/deals'
import type { DealKind } from '../types'
import SendGift from './SendGift.vue'
import SendMoney from './SendMoney.vue'
import TopUpSheet from './TopUpSheet.vue'

const open = defineModel<boolean>('open', { required: true })
const props = defineProps<{ context: ChatLinkContext; people: TalkPerson[]; group: boolean }>()
const emit = defineEmits<{ send: [card: ShareCard] }>()
const { t } = useI18n()
const { cents, faceOf } = useWallet()
const sender = useSend(props, cents)
const { kind, draft, busy, money, asking, problem, short, submit, reset } = sender
const topping = ref(false)
const tab = computed({ get: () => kind.value as string, set: (v) => { kind.value = v as DealKind } })
// 換了一段對話，填到一半的不留著。
watch(() => props.context.chatId, reset)
const tabs = computed(() => (['red', 'transfer', 'gift'] as const).map((id) => ({ id, label: t(`wallet.send.${id}`) })))
const action = computed(() => {
  if (short.value) return t('wallet.send.short')
  const what = t(kind.value === 'gift' ? (asking.value ? 'wallet.send.askNow' : 'wallet.send.giveNow') : kind.value === 'red' ? 'wallet.send.sendRed' : 'wallet.send.pay')
  return money.value && kind.value !== 'gift' ? `${what} ${t('wallet.money', { n: yuan(money.value) })}` : what
})
/** 挑禮物的時候還沒有東西可以送。 */
const choosing = computed(() => kind.value === 'gift' && !draft.item)
async function go(): Promise<void> {
  if (short.value) { topping.value = true; return }
  const card = await submit()
  if (!card) return
  open.value = false
  emit('send', card)
}
</script>

<template>
  <BottomSheet v-model:open="open" :title="t('wallet.send.title')">
    <div class="send" data-part="send" :data-kind="kind">
      <SegmentTabs v-model="tab" look="line" :label="t('wallet.send.title')" :items="tabs" />
      <SendGift v-if="kind === 'gift'" :sender="sender" :people="people" :group="group" />
      <SendMoney v-else :sender="sender" :people="people" :group="group" :me="faceOf('me')" />
    </div>
    <template v-if="!choosing" #actions>
      <div class="end">
        <button type="button" class="left" data-act="top-up" @click="topping = true">{{ t('wallet.send.balance', { n: yuan(cents) }) }}</button>
        <GlassButton size="lg" class="go" :data-skin="short ? undefined : kind" data-act="send" :disabled="busy || !!problem" @click="go">{{ problem && problem !== 'empty' ? problem : action }}</GlassButton>
      </div>
    </template>
  </BottomSheet>
  <TopUpSheet v-model:open="topping" />
</template>

<style scoped>
@layer features {
  .send { display: grid; grid-template-columns: minmax(0, 1fr); gap: 18px; padding-bottom: 8px; }
  .end { display: flex; align-items: center; gap: 12px; }
  .left { min-height: 44px; font-size: 12.500px; color: var(--text-soft); text-align: start; font-variant-numeric: tabular-nums; }
  .go { flex: 1; min-width: 0; }
  .go[data-skin='red'] { background: linear-gradient(160deg, var(--packet-top), var(--packet-body)); color: var(--packet-ink); }
  .go[data-skin='transfer'] { background: linear-gradient(160deg, var(--slip-top), var(--slip-body)); color: var(--slip-ink); }
  .go:disabled { opacity: 0.45; }
}
</style>
