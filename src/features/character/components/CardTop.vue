<script setup lang="ts">
// 編輯頁左上：頭像（可上傳圖片；沒圖時點一下換漸層顏色）、和他聊天、看他的手機。
import { featureRoute, isUsable } from '@/core/feature'
import { useI18n } from '@/core/i18n'
import { AvatarBlob, Icon } from '@/ui'
import ImagePicker from '@/ui/components/ImagePicker.vue'
import type { CardForm } from '../composables/useCardEditor'

const form = defineModel<CardForm>('form', { required: true })
const busy = defineModel<boolean>('busy', { required: true })
defineProps<{ id?: string }>()
const { t } = useI18n()
</script>

<template>
  <div class="top">
    <button type="button" class="ava" :disabled="!!form.avatarId" :aria-label="t('character.changeColor')" @click="form.seed = (form.seed + 1) % 6">
      <AvatarBlob :seed="form.seed" :asset-id="form.avatarId" :size="88" shape="round" />
    </button>
    <span v-if="!form.avatarId" class="hint">{{ t('character.changeColor') }}</span>
    <ImagePicker v-model:busy="busy" v-model="form.avatarId" :label="t('character.avatar')" />
    <div class="links">
      <button type="button" class="act pin" data-act="pin" :aria-pressed="!!form.pinned" @click="form.pinned = !form.pinned"><Icon name="star" :size="15" />{{ t(form.pinned ? 'character.pinned' : 'character.pin') }}</button>
      <RouterLink v-if="id && isUsable('chat')" class="act" :to="featureRoute('chat', 'room', { with: id })">{{ t('character.chat') }}</RouterLink>
      <RouterLink v-if="id && isUsable('his-phone')" class="act" :to="featureRoute('his-phone', 'phone', { with: id })">{{ t('character.phone') }}</RouterLink>
    </div>
  </div>
</template>

<style scoped>
@layer features {
  .top { display: flex; flex-direction: column; align-items: center; gap: 8px; }
  .ava:disabled { cursor: default; }
  .ava { border-radius: 50%; box-shadow: 0 0 0 4px rgb(var(--line-rgb) / 0.12), 0 0 18px rgb(var(--halo-rgb) / 0.6); }
  .hint { max-width: 300px; font-size: 11.5px; line-height: 1.5; color: var(--text-soft); text-align: center; }
  .links { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; }
  .act { min-height: 38px; display: inline-flex; align-items: center; padding: 0 16px; border: 1px solid var(--ghost-border); border-radius: var(--radius-pill); background: var(--ghost-bg); color: inherit; font-size: 13px; text-decoration: none; }
  .pin { gap: 6px; }
  .pin[aria-pressed='true'] { background: var(--accent-soft); }
  .pin[aria-pressed='true'] :deep(svg) { fill: currentColor; }
  .act:hover { border-color: currentColor; }
}
</style>
