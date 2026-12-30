<script setup lang="ts">
// 寫日記時可以加的：貼紙、夾一張小紙條。
import { useI18n } from '@/core/i18n'
import type { Sticker } from '@/core/paper'
import { BottomSheet, GlassButton, StickerArt, TextField } from '@/ui'

const open = defineModel<boolean>('open', { required: true })
const tucked = defineModel<string>('tucked', { required: true })
defineProps<{ stickers: readonly Sticker[]; chosen: Sticker[] }>()
const emit = defineEmits<{ toggle: [s: Sticker] }>()
const { t } = useI18n()
</script>

<template>
  <BottomSheet v-model:open="open" :title="t('diary.write.extras')">
    <div class="set" data-set="extras">
      <h3>{{ t('diary.write.stickers') }}</h3>
      <div class="row" role="group" :aria-label="t('diary.write.stickers')"><button v-for="s in stickers" :key="s" type="button" :aria-pressed="chosen.includes(s)" :aria-label="t(`common.paper.stickers.${s}`)" @click="emit('toggle', s)"><StickerArt :name="s" :size="32" /></button></div>
      <TextField v-model="tucked" :label="t('diary.write.tucked')" :placeholder="t('diary.write.tuckedPh')" />
    </div>
    <template #actions><GlassButton block @click="open = false">{{ t('common.done') }}</GlassButton></template>
  </BottomSheet>
</template>

<style scoped>
@layer features {
  .set { display: grid; gap: 14px; }
  h3 { margin: 0; font-size: 14px; font-weight: 500; }
  .row { display: flex; flex-wrap: wrap; gap: 8px; }
  .row button { width: 50px; height: 50px; display: grid; place-items: center; border-radius: 14px; }
  .row [aria-pressed='true'] { background: var(--accent-soft); box-shadow: inset 0 0 0 1.5px var(--accent); }
}
</style>
