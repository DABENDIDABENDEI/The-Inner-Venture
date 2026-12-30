<script setup lang="ts">
// 這本日記的設定：名字、封面、內頁、他多久寫好、刪掉整本。
import { computed, nextTick, ref } from 'vue'
import { useI18n } from '@/core/i18n'
import { PAPERS, STICKERS, TAPES, type Sticker } from '@/core/paper'
import { BottomSheet, GlassButton, ModalDialog, PaperPick, SegPick, showToast, StickerArt, TextField, useBack } from '@/ui'
import { diaryRepo } from '../logic/flow'
import { COVERS, PACES, type DiaryBook } from '../types'

const open = defineModel<boolean>('open', { required: true })
const props = defineProps<{ book: DiaryBook; name: string }>()
const { t } = useI18n()
const back = useBack(() => '/app/diary/home')
const removing = ref(false)
async function set(patch: Partial<DiaryBook>): Promise<void> {
  try { await (await diaryRepo()).update(props.book.id, patch) } catch { showToast(t('common.error'), 'error') }
}
const title = computed({ get: () => props.book.title, set: (v) => { void set({ title: v.slice(0, 16) }) } })
const pace = computed({ get: () => props.book.pace, set: (v) => { void set({ pace: v }) } })
const paper = computed({ get: () => props.book.sheet.paper, set: (v) => { void set({ sheet: { ...props.book.sheet, paper: v } }) } })
const tape = computed({ get: () => props.book.sheet.tape, set: (v) => { void set({ sheet: { ...props.book.sheet, tape: v } }) } })
const stick = (s: Sticker): Promise<void> => set({ sticker: props.book.sticker === s ? undefined : s })
async function remove(): Promise<void> {
  try {
    const { id } = props.book
    // 抽屜開著時，返回只會關掉抽屜，所以先關。
    open.value = false
    await nextTick()
    await (await diaryRepo()).remove(id)
    await back(id)
  } catch { showToast(t('common.error'), 'error') }
}
</script>

<template>
  <BottomSheet v-model:open="open" :title="t('diary.settings.title')">
    <div class="set" data-set="book">
      <TextField v-model="title" :label="t('diary.settings.name')" :placeholder="name" />
      <div class="group">
        <h3>{{ t('diary.settings.pace') }}</h3>
        <SegPick v-model="pace" :label="t('diary.settings.pace')" :options="PACES.map((v) => ({ v, label: t(`diary.pace.${v}`) }))" />
        <p>{{ t(`diary.paceNote.${pace}`, { name }) }}</p>
      </div>
      <div class="group">
        <h3>{{ t('diary.settings.cover') }}</h3>
        <div class="row" role="radiogroup" :aria-label="t('diary.settings.cover')"><button v-for="c in COVERS" :key="c" type="button" role="radio" class="dot" :aria-checked="book.cover === c" :aria-label="t(`diary.covers.${c}`)" :style="{ background: `var(--book-${c})` }" @click="set({ cover: c })" /></div>
        <div class="row" role="group" :aria-label="t('diary.settings.sticker')"><button v-for="s in STICKERS" :key="s" type="button" class="st" :aria-pressed="book.sticker === s" :aria-label="t(`common.paper.stickers.${s}`)" @click="stick(s)"><StickerArt :name="s" :size="30" /></button></div>
      </div>
      <PaperPick v-model:paper="paper" v-model:tape="tape" :papers="PAPERS" :tapes="TAPES" />
      <GlassButton variant="ghost" block class="danger" @click="removing = true">{{ t('diary.settings.remove') }}</GlassButton>
    </div>
    <ModalDialog v-model:open="removing" :title="t('diary.settings.removeAsk')" danger @confirm="remove" />
  </BottomSheet>
</template>

<style scoped>
@layer features {
  .set { display: grid; gap: 20px; padding-bottom: 8px; }
  .group { display: grid; gap: 10px; }
  h3 { margin: 0; font-size: 14px; font-weight: 500; }
  p { margin: 0; font-size: 12.5px; line-height: 1.6; color: var(--text-soft); }
  .row { display: flex; flex-wrap: wrap; gap: 8px; }
  .dot { width: 44px; height: 44px; border-radius: 12px; }
  .dot[aria-checked='true'] { box-shadow: 0 0 0 2px var(--accent); }
  .st { width: 46px; height: 46px; display: grid; place-items: center; border-radius: 13px; }
  .st[aria-pressed='true'] { background: var(--accent-soft); box-shadow: inset 0 0 0 1.5px var(--accent); }
  .danger { color: var(--danger); }
}
</style>
