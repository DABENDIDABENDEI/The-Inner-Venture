<script setup lang="ts">
// 日記的一頁：日期、天氣、心情、內文、貼紙，和夾在裡面的小紙條。
import { computed } from 'vue'
import { formatMonthDayWeekday, formatTime, useI18n } from '@/core/i18n'
import { penOf } from '@/core/paper'
import { PaperSheet, PaperText, StickerArt } from '@/ui'
import type { DiaryBook, DiaryPage } from '../types'
import TuckedNote from './TuckedNote.vue'

const props = defineProps<{ page: DiaryPage; book: DiaryBook; n: number; name: string }>()
const emit = defineEmits<{ unfold: [] }>()
const { t } = useI18n()
const writer = computed(() => (props.page.by === 'me' ? 'me' : props.page.characterId))
const date = computed(() => { const d = new Date(props.page.at); return `${formatMonthDayWeekday(d)} ${formatTime(d)}` })
/** 心情也可能畫了重點或劃掉。 */
const feel = computed(() => [props.page.weather, props.page.mood].filter(Boolean).join('　').replace(/~~|==/g, ''))
</script>

<template>
  <PaperSheet class="page" :sheet="book.sheet" :pen="penOf(writer)" :data-by="page.by">
    <header class="head"><time>{{ date }}</time><span v-if="feel">{{ feel }}</span></header>
    <PaperText class="text" :text="page.text" :notes="page.notes" :paper="book.sheet.paper" />
    <div v-if="page.stickers.length" class="stickers"><StickerArt v-for="(s, i) in page.stickers" :key="s" :name="s" :size="54" :style="{ rotate: `${i % 2 ? 11 : -8}deg` }" /></div>
    <TuckedNote v-if="page.tucked" :text="page.tucked" :writer="writer" :label="page.by === 'me' ? t('diary.tucked.mine') : t('diary.tucked.his', { name })" :open="page.by === 'me' ? false : page.found" @unfold="emit('unfold')" />
    <span class="n" aria-hidden="true">{{ n }}</span>
  </PaperSheet>
</template>

<style scoped>
@layer features {
  .page { min-height: 100%; display: flex; flex-direction: column; padding-bottom: 46px; }
  .head { min-height: var(--line); display: flex; flex-wrap: wrap; justify-content: space-between; column-gap: 16px; margin-bottom: var(--line); font-size: 0.86em; opacity: 0.82; }
  .stickers { display: flex; justify-content: flex-end; gap: 14px; padding: 26px 6px 6px; }
  .n { position: absolute; bottom: 10px; left: 0; right: 0; text-align: center; font-size: 13px; line-height: 20px; opacity: 0.5; }
}
</style>
