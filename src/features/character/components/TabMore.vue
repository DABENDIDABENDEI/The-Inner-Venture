<script setup lang="ts">
// 進階：只給這張卡用的提示、作者資訊、匯出。
import { useI18n } from '@/core/i18n'
import { GlassButton, TextField } from '@/ui'
import type { CardForm } from '../composables/useCardEditor'
import { useCardFiles } from '../composables/useCardFiles'
import type { CardInput } from '../types'

const form = defineModel<CardForm>('form', { required: true })
defineProps<{ card: CardInput }>()
const { t } = useI18n()
const { busy, save } = useCardFiles()
</script>

<template>
  <TextField v-model="form.systemPrompt" multiline :rows="3" :label="t('character.fields.systemPrompt')" :placeholder="t('character.systemPh')" />
  <TextField v-model="form.finalPrompt" multiline :rows="3" :label="t('character.fields.finalPrompt')" :placeholder="t('character.finalPh')" />
  <TextField v-model="form.creator" :label="t('character.fields.creator')" />
  <TextField v-model="form.creatorNotes" multiline :rows="3" :label="t('character.fields.creatorNotes')" :placeholder="t('character.notesPh')" />
  <div class="export">
    <p class="hint">{{ t('character.file.hint') }}</p>
    <GlassButton variant="ghost" :disabled="busy || !card.name" @click="save(card, 'png')">{{ t('character.file.png') }}</GlassButton>
    <GlassButton variant="ghost" :disabled="busy || !card.name" @click="save(card, 'json')">{{ t('character.file.json') }}</GlassButton>
  </div>
</template>

<style scoped>
@layer features {
  .export { display: flex; flex-wrap: wrap; gap: 8px; }
  .hint { width: 100%; font-size: 12.5px; line-height: 1.6; color: var(--text-soft); }
}
</style>
