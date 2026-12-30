<script setup lang="ts">
// 在他的日記旁邊寫字：選一句，寫在旁邊。寫過的可以刪掉。
import { computed, ref, watch } from 'vue'
import { useI18n } from '@/core/i18n'
import { plainText } from '@/core/paper'
import { BottomSheet, GlassButton, Icon, showToast, TextField } from '@/ui'
import { diaryRepo } from '../logic/flow'
import type { DiaryPage } from '../types'

const open = defineModel<boolean>('open', { required: true })
const props = defineProps<{ page: DiaryPage }>()
const { t } = useI18n()
const text = ref('')
const quote = ref('')
/** 一句一句給你選；劃掉的那句也可以寫，所以從原文切。 */
const parts = computed(() => plainText(props.page.text).split(/(?<=[。！？!?…])|\n/).map((s) => s.trim()).filter((s) => s.length > 1 && props.page.text.includes(s)))
const mine = computed(() => props.page.notes.filter((n) => n.by === 'me'))
watch(open, (on) => { if (on) { text.value = ''; quote.value = '' } })
async function save(): Promise<void> {
  if (!text.value.trim()) return
  try {
    await (await diaryRepo()).addNote(props.page.id, { text: text.value.trim(), by: 'me', ...(quote.value ? { quote: quote.value } : {}) })
    open.value = false
  } catch { showToast(t('common.error'), 'error') }
}
async function drop(id: string): Promise<void> {
  try { await (await diaryRepo()).removeNote(props.page.id, id) } catch { showToast(t('common.error'), 'error') }
}
</script>

<template>
  <BottomSheet v-model:open="open" :title="t('diary.note.title')" :dirty="!!text.trim()" @save="save">
    <div class="form" data-set="note">
      <div class="parts" role="radiogroup" :aria-label="t('diary.note.where')">
        <button type="button" role="radio" :aria-checked="!quote" @click="quote = ''">{{ t('diary.note.whole') }}</button>
        <button v-for="p in parts" :key="p" type="button" role="radio" :aria-checked="quote === p" @click="quote = p">{{ p }}</button>
      </div>
      <TextField v-model="text" :label="t('diary.note.text')" :placeholder="t('diary.note.ph')" />
      <div v-for="n in mine" :key="n.id" class="old"><span>{{ n.text }}</span><button type="button" :aria-label="t('diary.note.remove', { text: n.text })" @click="drop(n.id)"><Icon name="close" :size="16" /></button></div>
    </div>
    <template #actions><GlassButton block :disabled="!text.trim()" @click="save">{{ t('diary.note.save') }}</GlassButton></template>
  </BottomSheet>
</template>

<style scoped>
@layer features {
  .form { display: grid; gap: 14px; }
  .parts { max-height: 220px; overflow-y: auto; overscroll-behavior: contain; display: grid; gap: 8px; }
  .parts button { min-height: 44px; padding: 9px 14px; text-align: start; font-size: 14px; line-height: 1.5; border: 1px solid var(--ghost-border); border-radius: 14px; background: var(--ghost-bg); }
  .parts button[aria-checked='true'] { border-color: var(--accent); box-shadow: inset 0 0 0 1px var(--accent); }
  .old { min-height: 44px; display: flex; align-items: center; gap: 8px; font-size: 14px; }
  .old span { flex: 1; min-width: 0; overflow-wrap: anywhere; }
  .old button { width: 44px; height: 44px; display: grid; place-items: center; }
}
</style>
