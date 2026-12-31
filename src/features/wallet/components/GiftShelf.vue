<script setup lang="ts">
// 禮物收藏冊：布封面、縫線分頁，每一格是一個小口袋，用的是當時的包裝。點了看小卡。
import { computed } from 'vue'
import { useI18n } from '@/core/i18n'
import { GiftArt, useKept } from '@/ui'
import { isGiftOf, ownerOf, payerOf } from '../logic/deals'
import { wrapOf } from '../logic/wraps'
import type { Deal } from '../types'
import PouchPart from './art/PouchPart.vue'
import SealArt from './art/SealArt.vue'
import WrapPatch from './WrapPatch.vue'

const props = defineProps<{ deals: Deal[]; nameOf: (id: string) => string }>()
const emit = defineEmits<{ open: [deal: string] }>()
const { t } = useI18n()
const SIDES = ['got', 'gave'] as const
const side = useKept<string>('side', 'got')
const rows = computed(() => props.deals.filter((d) => (side.value === 'got' ? isGiftOf(d, 'me') : d.kind === 'gift' && !d.ask && d.from === 'me' && d.state !== 'back')))
/** 東西少的時候補幾個空口袋。 */
const blanks = computed(() => Math.max(0, 4 - rows.value.length))
const line = (d: Deal): string => (side.value === 'got' ? t('wallet.home.from', { name: props.nameOf(payerOf(d)) }) : t('wallet.home.to', { name: props.nameOf(ownerOf(d)) }))
</script>

<template>
  <div class="album" data-part="album" data-wrap="cloth" data-tint="gift">
    <WrapPatch class="cover" wrap="cloth" tint="gift" ground="tint" :gap="7">
      <WrapPatch class="name" wrap="cloth" tint="gift" :gap="4"><b>{{ t('wallet.home.album') }}</b><small>{{ t('wallet.home.count', { n: rows.length }) }}</small></WrapPatch>
      <svg viewBox="0 0 100 100" aria-hidden="true"><SealArt wrap="cloth" /></svg>
    </WrapPatch>
    <div class="sides" role="tablist" :aria-label="t('wallet.home.album')">
      <button v-for="s in SIDES" :key="s" type="button" role="tab" :aria-selected="side === s" @click="side = s">{{ t(`wallet.home.${s}`) }}</button>
    </div>
    <WrapPatch class="leaf" wrap="cloth" tint="gift" ground="page" :gap="8">
      <p v-if="!rows.length" class="none">{{ t(side === 'got' ? 'wallet.home.noGifts' : 'wallet.home.noSent') }}</p>
      <div v-else class="grid">
        <button v-for="d in rows" :key="d.id" type="button" data-part="shelf-gift" @click="emit('open', d.id)">
          <span class="slot" :data-wrap="wrapOf(d)" data-tint="gift"><GiftArt :art="d.item!.art" :size="84" /><PouchPart class="pocket" :wrap="wrapOf(d)" part="front" /></span>
          <b>{{ d.item!.name }}</b><small>{{ line(d) }}</small>
        </button>
        <span v-for="n in blanks" :key="n" class="blank" aria-hidden="true"><PouchPart wrap="cloth" part="front" /></span>
      </div>
    </WrapPatch>
  </div>
</template>

<style scoped>
@layer features {
  .album { padding: 16px 9px 26px 4px; font-family: var(--font-round); font-weight: 700; }
  .cover { z-index: 2; min-height: 104px; display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 18px 24px; }
  .cover > svg { width: 62px; height: 62px; flex: none; overflow: visible; }
  .name { --r: 13px; min-width: 0; display: grid; gap: 1px; padding: 11px 18px; }
  .name b { font-size: 17.500px; line-height: 1.35; }
  small { font-size: 12.500px; color: var(--w-soft); }
  /* 夾在封面和內頁中間的分頁標籤。 */
  .sides { position: relative; z-index: 1; display: flex; gap: 8px; margin: 9px 22px -3px; }
  .sides button { min-width: 84px; height: 44px; padding: 0 18px 4px; border: var(--w-rim) solid var(--w-line); border-bottom: 0; border-radius: 15px 15px 0 0; background: var(--w-weave), var(--w-gift); color: var(--w-line); font: 700 15.500px/1 var(--font-round); }
  .sides button[aria-selected='true'] { z-index: 1; height: 47px; margin-bottom: -3px; background: var(--tint-page); }
  .leaf { padding: 20px 12px 18px; }
  .none { padding: 56px 0; text-align: center; font-size: 15px; color: var(--w-soft); }
  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(118px, 1fr)); row-gap: 20px; }
  .grid button { min-width: 0; display: grid; justify-items: center; align-content: end; padding: 2px 6px; border-inline-end: 2px dashed color-mix(in srgb, var(--w-gift-deep) 45%, transparent); color: var(--w-text); }
  .grid button:last-child { border-color: transparent; }
  .blank { align-self: end; justify-self: center; width: 108px; margin-bottom: 48px; opacity: 0.28; }
  .slot { position: relative; width: 108px; display: grid; justify-items: center; margin-bottom: 9px; }
  .slot > img { margin-bottom: -40px; transition: translate 160ms ease-out; }
  .grid button:active img { translate: 0 -8px; }
  .pocket { position: relative; }
  .grid :is(b, small) { max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .grid b { font-size: 14.500px; line-height: 1.4; }
}
</style>
