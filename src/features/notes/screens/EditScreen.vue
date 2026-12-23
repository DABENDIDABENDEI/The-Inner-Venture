<script setup lang="ts">
// 寫一篇隨筆：天氣、標題、內文、一句英文小字（主畫面會顯示）。
import { computed, ref } from 'vue'
import { useI18n } from '@/core/i18n'
import { AppScreen, ExpandEditor, GlassButton, GlassCard, Icon, ModalDialog, UnsavedDialog } from '@/ui'
import { useNoteEditor } from '../composables/useNoteEditor'
import type { NoteMood } from '../types'

const { t } = useI18n()
const { isNew, title, body, whisper, mood, date, save, remove, asking, discard } = useNoteEditor()
const MOODS: NoteMood[] = ['rainy', 'cloudy', 'sunny', 'starry']
const confirming = ref(false)
const heading = computed(() => (isNew ? t('notes.new') : date.value || t('notes.title')))
</script>

<template>
  <AppScreen screen="notes-edit" feature="notes" :title="heading" back-to="/app/notes/home">
    <template #end>
      <GlassButton v-if="!isNew" variant="round" :aria-label="t('notes.remove')" @click="confirming = true"><Icon name="trash" :size="20" /></GlassButton>
    </template>
    <div class="moods" role="group" :aria-label="t('notes.moodLabel')">
      <button v-for="m in MOODS" :key="m" type="button" class="mood" :aria-pressed="mood === m" :data-state="mood === m ? 'on' : 'off'" @click="mood = m">
        {{ t(`notes.mood.${m}`) }}
      </button>
    </div>
    <GlassCard radius="card" pad="16px 18px" class="paper">
      <div class="head">
        <input v-model="title" class="title" :placeholder="t('notes.titlePh')" :aria-label="t('notes.titlePh')">
        <ExpandEditor v-model="body" :title="title || heading" :placeholder="t('notes.bodyPh')" />
      </div>
      <textarea v-model="body" class="body" :placeholder="t('notes.bodyPh')" :aria-label="t('notes.bodyPh')" />
      <textarea v-model="whisper" class="wh" rows="2" :placeholder="t('notes.whisperPh')" :aria-label="t('notes.whisperLabel')" />
    </GlassCard>
    <GlassButton block size="lg" class="save" @click="save">{{ t('common.save') }}</GlassButton>
    <ModalDialog v-model:open="confirming" :title="t('notes.removeConfirm')" danger @confirm="remove" />
    <UnsavedDialog v-model:open="asking" @save="save" @discard="discard" />
  </AppScreen>
</template>

<style scoped>
@layer features {
  .head { display: flex; align-items: center; gap: 8px; }
  .head .title { flex: 1; min-width: 0; }
  .moods { display: flex; gap: 8px; }
  .mood { height: 32px; padding: 0 14px; border-radius: 16px; border: 1px solid var(--ghost-border); background: var(--ghost-bg); font-size: 12px; color: inherit; }
  .mood[data-state='on'] { background: var(--pill-bg); color: var(--pill-text); text-shadow: none; }
  .paper { margin-top: 12px; display: flex; flex-direction: column; gap: 10px; }
  input, textarea { width: 100%; border: 0; background: none; color: inherit; font: inherit; outline: none; text-shadow: inherit; }
  .title { font-size: 18px; font-weight: var(--weight-regular); letter-spacing: 1px; }
  .body { min-height: 260px; resize: none; font-size: 14px; line-height: 1.8; }
  .wh { padding-top: 10px; border-top: 1px solid var(--hairline); resize: none; font-family: var(--font-serif); font-style: italic; font-size: 17px; line-height: 1.3; }
  .save { margin-top: 16px; }
}
</style>
