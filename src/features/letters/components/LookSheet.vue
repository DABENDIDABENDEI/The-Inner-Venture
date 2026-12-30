<script setup lang="ts">
// 信封和信紙的樣子：信封顏色、郵票、紙張。上面是寄出去的樣子。
import { computed } from 'vue'
import { useI18n } from '@/core/i18n'
import { PAPERS, STICKERS, TAPES, type Sheet, type Sticker } from '@/core/paper'
import { BottomSheet, PaperPick, StickerArt } from '@/ui'
import { ENVELOPES, type Envelope, type LetterDraft } from '../types'
import EnvelopeArt from './EnvelopeArt.vue'

const open = defineModel<boolean>('open', { required: true })
const props = defineProps<{ draft: LetterDraft; from: string; to: string }>()
const emit = defineEmits<{ set: [patch: { sheet?: Sheet; envelope?: Envelope; stamp?: Sticker }] }>()
const { t } = useI18n()
const paper = computed({ get: () => props.draft.sheet.paper, set: (v) => emit('set', { sheet: { ...props.draft.sheet, paper: v } }) })
const tape = computed({ get: () => props.draft.sheet.tape, set: (v) => emit('set', { sheet: { ...props.draft.sheet, tape: v } }) })
</script>

<template>
  <BottomSheet v-model:open="open" :title="t('letters.write.look')">
    <div class="set" data-set="look">
      <EnvelopeArt class="env" :from="from" :to="to" writer="me" :envelope="draft.envelope" :stamp="draft.stamp" />
      <h3>{{ t('letters.look.envelope') }}</h3>
      <div class="row" role="radiogroup" :aria-label="t('letters.look.envelope')"><button v-for="e in ENVELOPES" :key="e" type="button" role="radio" class="dot" :aria-checked="draft.envelope === e" :aria-label="t(`letters.look.envelopes.${e}`)" :style="{ background: `var(--envelope-${e})` }" @click="emit('set', { envelope: e })" /></div>
      <h3>{{ t('letters.look.stamp') }}</h3>
      <div class="row" role="radiogroup" :aria-label="t('letters.look.stamp')"><button v-for="s in STICKERS" :key="s" type="button" role="radio" class="st" :aria-checked="draft.stamp === s" :aria-label="t(`common.paper.stickers.${s}`)" @click="emit('set', { stamp: s })"><StickerArt :name="s" :size="30" /></button></div>
      <PaperPick v-model:paper="paper" v-model:tape="tape" :papers="PAPERS" :tapes="TAPES" />
    </div>
  </BottomSheet>
</template>

<style scoped>
@layer features {
  .set { display: grid; gap: 12px; padding-bottom: 8px; }
  .env { width: min(74%, 290px); margin: 4px auto 14px; }
  h3 { margin: 4px 0 0; font-size: 14px; font-weight: 500; }
  .row { display: flex; flex-wrap: wrap; gap: 8px; }
  .dot { width: 56px; height: 44px; border-radius: 10px; }
  .dot[aria-checked='true'] { box-shadow: 0 0 0 2px var(--accent); }
  .st { width: 46px; height: 46px; display: grid; place-items: center; border-radius: 13px; }
  .st[aria-checked='true'] { background: var(--accent-soft); box-shadow: inset 0 0 0 1.5px var(--accent); }
}
</style>
