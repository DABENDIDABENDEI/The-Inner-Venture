<script setup lang="ts">
// 編輯角色卡：頭像（點一下換顏色）、名字、一句話、標籤、性格、場景、開場白。
import { ref } from 'vue'
import { useI18n } from '@/core/i18n'
import { AppScreen, AvatarBlob, GlassButton, GlassCard, Icon, ModalDialog, TextField, showToast } from '@/ui'
import { useCardEditor } from '../composables/useCardEditor'

const { t } = useI18n()
const { isNew, form, save, remove } = useCardEditor()
const confirming = ref(false)
async function onSave(): Promise<void> {
  if (!(await save())) showToast(t('character.needName'))
}
</script>

<template>
  <AppScreen screen="character-edit" feature="character" :title="isNew ? t('character.new') : form.name" back-to="/app/character/home">
    <template #end>
      <GlassButton v-if="!isNew" variant="round" :aria-label="t('character.remove')" @click="confirming = true"><Icon name="trash" :size="20" /></GlassButton>
    </template>
    <div class="top">
      <button type="button" class="ava" :aria-label="t('character.changeColor')" @click="form.seed = (form.seed + 1) % 6"><AvatarBlob :seed="form.seed" :size="88" shape="round" /></button>
      <span class="hint">{{ t('character.changeColor') }}</span>
    </div>
    <GlassCard radius="card" pad="16px 18px" class="form">
      <TextField v-model="form.name" :label="t('character.fields.name')" />
      <TextField v-model="form.tagline" :label="t('character.fields.tagline')" />
      <TextField v-model="form.tags" :label="t('character.fields.tags')" :placeholder="t('character.tagsPh')" />
      <TextField v-model="form.personality" multiline :rows="3" :label="t('character.fields.personality')" />
      <TextField v-model="form.scenario" multiline :rows="2" :label="t('character.fields.scenario')" />
      <TextField v-model="form.greeting" multiline :rows="2" :label="t('character.fields.greeting')" />
    </GlassCard>
    <GlassButton block size="lg" class="save" @click="onSave">{{ t('common.save') }}</GlassButton>
    <ModalDialog v-model:open="confirming" :title="t('character.removeConfirm', { name: form.name })" danger @confirm="remove" />
  </AppScreen>
</template>

<style scoped>
@layer features {
  .top { display: flex; flex-direction: column; align-items: center; gap: 6px; }
  .ava { border-radius: 50%; box-shadow: 0 0 0 4px rgba(200, 215, 255, 0.12), 0 0 18px rgba(160, 185, 255, 0.6); }
  .hint { font-size: 11px; opacity: 0.7; }
  .form { margin-top: 14px; display: flex; flex-direction: column; gap: 12px; }
  .save { margin: 16px 0 24px; }
}
</style>
