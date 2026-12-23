<script setup lang="ts">
// 編輯角色卡：頭像（可上傳圖片；沒圖時點一下換漸層顏色）、名字、一句話、標籤、性格、場景、開場白。
import { ref } from 'vue'
import { useI18n } from '@/core/i18n'
import { AppScreen, AvatarBlob, GlassButton, GlassCard, Icon, ModalDialog, TextField, UnsavedDialog, showToast } from '@/ui'
import ImagePicker from '@/ui/components/ImagePicker.vue'
import { useCardEditor } from '../composables/useCardEditor'

const { t } = useI18n()
const { isNew, form, loaded, saving, save, remove, loadError, asking, discard } = useCardEditor()
async function onRemove(): Promise<void> {
  try { await remove() } catch { showToast(t('common.error'), 'error') }
}
const busy = ref(false)
const confirming = ref(false)
async function onSave(): Promise<void> {
  const r = await save()
  if (r === 'needName') showToast(t('character.needName'))
  else if (r === 'failed') showToast(t('character.saveFailed'))
}
</script>

<template>
  <AppScreen screen="character-edit" feature="character" :title="isNew ? t('character.new') : form.name" back-to="/app/character/home">
    <template #end>
      <GlassButton v-if="!isNew && loaded" :disabled="busy || saving" variant="round" :aria-label="t('character.remove')" @click="confirming = true"><Icon name="trash" :size="20" /></GlassButton>
    </template>
    <p v-if="loadError" role="alert">{{ t('common.error') }}</p>
    <div v-else class="split">
      <div v-if="loaded" class="top">
        <button
          type="button" class="ava" :disabled="!!form.avatarId" :aria-label="t('character.changeColor')"
          @click="form.seed = (form.seed + 1) % 6"
        >
          <AvatarBlob :seed="form.seed" :asset-id="form.avatarId" :size="88" shape="round" />
        </button>
        <span v-if="!form.avatarId" class="hint">{{ t('character.changeColor') }}</span>
        <ImagePicker v-model:busy="busy" v-model="form.avatarId" :label="t('character.avatar')" />
      </div>
      <GlassCard v-if="loaded" radius="card" pad="16px 18px" class="form">
        <TextField v-model="form.name" :label="t('character.fields.name')" />
        <TextField v-model="form.tagline" :label="t('character.fields.tagline')" />
        <TextField v-model="form.tags" :label="t('character.fields.tags')" :placeholder="t('character.tagsPh')" />
        <TextField v-model="form.personality" multiline :rows="3" :label="t('character.fields.personality')" />
        <TextField v-model="form.scenario" multiline :rows="2" :label="t('character.fields.scenario')" />
        <TextField v-model="form.greeting" multiline :rows="2" :label="t('character.fields.greeting')" />
      </GlassCard>
      <GlassButton block size="lg" class="save" :disabled="!loaded || busy || saving" @click="onSave">{{ t('common.save') }}</GlassButton>
    </div>
    <ModalDialog v-model:open="confirming" :title="t('character.removeConfirm', { name: form.name })" :message="t('character.removeHint')" danger @confirm="onRemove" />
    <UnsavedDialog v-model:open="asking" @save="onSave" @discard="discard" />
  </AppScreen>
</template>

<style scoped>
@layer features {
  .top { display: flex; flex-direction: column; align-items: center; gap: 6px; }
  .ava:disabled { cursor: default; }
  .ava { border-radius: 50%; box-shadow: 0 0 0 4px rgb(var(--line-rgb) / 0.12), 0 0 18px rgb(var(--halo-rgb) / 0.6); }
  .hint { font-size: 11px; opacity: 0.7; }
  .form { margin-top: 14px; display: flex; flex-direction: column; gap: 12px; }
  .save { margin: 16px 0 24px; }
  /* 電腦：左邊頭像和保存固定，右邊兩欄填資料。 */
  @container phone (min-width: 1000px) {
    .split { display: grid; grid-template: auto 1fr / 220px minmax(0, 1fr); gap: 0 28px; align-items: start; }
    .top { position: sticky; top: 0; padding-top: 12px; }
    .save { grid-area: 2 / 1; position: sticky; top: 190px; }
    .form { grid-area: 1 / 2 / 3 / 3; margin: 0 0 20px; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px 18px; }
    .form > :deep(:nth-child(n + 3)) { grid-column: 1 / -1; }
  }
}
</style>
