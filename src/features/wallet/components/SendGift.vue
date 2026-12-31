<script setup lang="ts">
// 挑禮物：一整架可以選，或自己寫名稱。選了以後寫小卡，卡片上就是你的筆跡；也可以改成讓角色送你。
import { computed } from 'vue'
import type { TalkPerson } from '@/core/feature'
import { ANY_GIFT, GIFT_ARTS, giftPrice } from '@/core/gifts'
import { useI18n } from '@/core/i18n'
import { penOf } from '@/core/paper'
import { GiftArt, Icon, PaperSheet, SegPick, TextField } from '@/ui'
import type { Sender } from '../composables/useSend'
import AmountField from './AmountField.vue'
import WrapArt from './art/WrapArt.vue'
import PeopleRow from './PeopleRow.vue'
import WrapPatch from './WrapPatch.vue'
import WrapPick from './WrapPick.vue'

const props = defineProps<{ sender: Sender; people: TalkPerson[]; group: boolean }>()
const { t } = useI18n()
const s = props.sender
const shelf = GIFT_ARTS.filter((x) => x !== ANY_GIFT)
const who = computed({ get: () => s.to.value, set: (v) => { s.draft.to = v } })
const toName = computed(() => props.people.find((p) => p.id === s.to.value)?.name ?? '')
</script>

<template>
  <div v-if="!s.draft.item" class="shelf">
    <button type="button" data-gift="own" @click="s.pick(ANY_GIFT, '', true)"><span class="own"><Icon name="edit" :size="26" /></span><b>{{ t('wallet.send.custom') }}</b></button>
    <button v-for="art in shelf" :key="art" type="button" :data-gift="art" @click="s.pick(art, t(`common.gifts.${art}`))">
      <GiftArt :art="art" :size="68" /><b>{{ t(`common.gifts.${art}`) }}</b><small>{{ t('wallet.money', { n: giftPrice(art) }) }}</small>
    </button>
  </div>
  <div v-else class="one">
    <WrapPatch class="picked" :wrap="s.draft.wrap" tint="gift" :gap="6">
      <span class="pair"><WrapArt v-if="s.draft.way === 'give'" kind="gift" :wrap="s.draft.wrap" :size="82" /><GiftArt :art="s.draft.item.art" :size="s.draft.way === 'give' ? 62 : 92" /></span>
      <span v-if="!s.draft.item.own" class="what"><b>{{ s.draft.item.name }}</b><small>{{ t('wallet.money', { n: s.draft.amount }) }}</small></span>
      <TextField v-else v-model="s.draft.item.name" class="name" :label="t('wallet.send.itemName')" :placeholder="t('wallet.send.itemHint')" />
      <button type="button" class="again" data-act="again" @click="s.back()">{{ t('wallet.send.change') }}</button>
    </WrapPatch>
    <WrapPick v-if="s.draft.way === 'give'" v-model="s.draft.wrap" kind="gift" />
    <AmountField v-if="s.draft.item.own" v-model="s.draft.amount" :label="t('wallet.send.price')" />
    <SegPick v-model="s.draft.way" block :label="t('wallet.send.title')" :options="[{ v: 'give', label: t('wallet.send.give') }, { v: 'ask', label: t('wallet.send.ask') }]" />
    <PeopleRow v-if="group" v-model="who" :people="people" />
    <PaperSheet class="card" :sheet="{ paper: 'plain', tape: 'pink' }" :pen="penOf('me')"><textarea v-model="s.draft.note" rows="2" maxlength="160" :aria-label="t('wallet.send.card')" :placeholder="t('wallet.send.cardHint', { name: toName })" /></PaperSheet>
  </div>
</template>

<style scoped>
@layer features {
  .shelf { display: grid; grid-template-columns: repeat(auto-fill, minmax(82px, 1fr)); gap: 14px 8px; padding: 4px 0 8px; }
  .shelf button { min-width: 0; display: grid; justify-items: center; align-content: start; gap: 2px; padding: 6px 2px; border-radius: 16px; }
  .shelf button:active { background: var(--ghost-bg); scale: 0.96; }
  .shelf b { max-width: 100%; margin-top: 3px; font-size: 13px; font-weight: 400; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  small { font-size: 11.500px; color: var(--text-soft); font-variant-numeric: tabular-nums; }
  .own { width: 68px; height: 68px; display: grid; place-items: center; border: 1.500px dashed var(--ghost-border); border-radius: 20px; }
  .one { display: grid; grid-template-columns: minmax(0, 1fr); gap: 18px; padding: 2px 0 10px; }
  .picked { min-height: 118px; display: flex; flex-wrap: wrap; align-items: center; gap: 4px 12px; margin-inline: 3px 6px; padding: 14px 16px 14px 14px; font-family: var(--font-round); font-weight: 700; }
  .pair { position: relative; width: 104px; min-height: 90px; flex: none; display: flex; align-items: center; justify-content: center; }
  .pair > img:last-child:not(:first-child) { position: absolute; right: -8px; bottom: -4px; }
  .pair > svg { margin-inline-end: 20px; }
  .what { flex: 1; min-width: 0; display: grid; gap: 3px; }
  .picked b { font-size: 18px; line-height: 1.35; overflow-wrap: anywhere; }
  .picked small { font-size: 14px; color: var(--w-soft); }
  .name { flex: 1; min-width: 118px; }
  .again { min-height: 44px; flex: none; margin-inline-start: auto; font-size: 13px; color: var(--w-soft); }
  .card { margin-top: 6px; padding: 24px 20px 14px; }
  textarea { width: 100%; padding: 0; border: 0; background: none; outline: none; resize: none; font: inherit; line-height: inherit; color: inherit; }
  textarea::placeholder { color: inherit; opacity: 0.5; }
}
</style>
