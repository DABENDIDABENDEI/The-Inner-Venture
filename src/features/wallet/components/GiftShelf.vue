<script setup lang="ts">
// 收到和送出的禮物擺在架子上，點了看小卡。
import { computed } from 'vue'
import { useI18n } from '@/core/i18n'
import { EmptyState, GiftArt, SegPick, useKept } from '@/ui'
import { isGiftOf, ownerOf, payerOf } from '../logic/deals'
import type { Deal } from '../types'

const props = defineProps<{ deals: Deal[]; nameOf: (id: string) => string }>()
const emit = defineEmits<{ open: [deal: string] }>()
const { t } = useI18n()
const side = useKept<string>('side', 'got')
const rows = computed(() => props.deals.filter((d) => (side.value === 'got' ? isGiftOf(d, 'me') : d.kind === 'gift' && !d.ask && d.from === 'me' && d.state !== 'back')))
const line = (d: Deal): string => (side.value === 'got' ? t('wallet.home.from', { name: props.nameOf(payerOf(d)) }) : t('wallet.home.to', { name: props.nameOf(ownerOf(d)) }))
</script>

<template>
  <div class="bar"><SegPick v-model="side" :label="t('wallet.home.gifts')" :options="[{ v: 'got', label: t('wallet.home.got') }, { v: 'gave', label: t('wallet.home.gave') }]" /></div>
  <EmptyState v-if="!rows.length" :text="t(side === 'got' ? 'wallet.home.noGifts' : 'wallet.home.noSent')" />
  <div v-else class="shelf">
    <button v-for="d in rows" :key="d.id" type="button" data-part="shelf-gift" @click="emit('open', d.id)">
      <GiftArt :art="d.item!.art" :size="82" /><span class="plank" aria-hidden="true" /><b>{{ d.item!.name }}</b><small>{{ line(d) }}</small>
    </button>
  </div>
</template>

<style scoped>
@layer features {
  .bar { display: flex; justify-content: center; padding: 14px 0 4px; }
  .shelf { display: grid; grid-template-columns: repeat(auto-fit, minmax(104px, 1fr)); row-gap: 22px; padding: 16px 0 24px; }
  button { min-width: 0; display: grid; justify-items: center; align-content: end; }
  button > img { filter: drop-shadow(0 5px 4px rgb(var(--shadow-rgb) / 0.22)); }
  button:active > img { translate: 0 -4px; }
  .plank { width: 100%; height: 9px; margin: -3px 0 9px; background: linear-gradient(var(--sheet-kraft), var(--envelope-kraft)); box-shadow: 0 5px 8px -3px rgb(var(--shadow-rgb) / 0.3); }
  b, small { max-width: 94%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  b { font-size: 13.500px; font-weight: 500; }
  small { font-size: 11.500px; color: var(--text-soft); }
}
</style>
