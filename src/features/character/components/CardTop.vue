<script setup lang="ts">
// 編輯頁左上：頭像（可上傳圖片；沒圖時點一下換漸層顏色）、和他聊天、是不是「主要的他」。
import { computed } from 'vue'
import { featureRoute, isUsable } from '@/core/feature'
import { mainCharacterId, setMainCharacter } from '@/core/identity'
import { useI18n } from '@/core/i18n'
import { AvatarBlob } from '@/ui'
import ImagePicker from '@/ui/components/ImagePicker.vue'
import type { CardForm } from '../composables/useCardEditor'

const form = defineModel<CardForm>('form', { required: true })
const busy = defineModel<boolean>('busy', { required: true })
const props = defineProps<{ id?: string }>()
const { t } = useI18n()
const isMain = computed(() => props.id === mainCharacterId.value)
</script>

<template>
  <div class="top">
    <button type="button" class="ava" :disabled="!!form.avatarId" :aria-label="t('character.changeColor')" @click="form.seed = (form.seed + 1) % 6">
      <AvatarBlob :seed="form.seed" :asset-id="form.avatarId" :size="88" shape="round" />
    </button>
    <span v-if="!form.avatarId" class="hint">{{ t('character.changeColor') }}</span>
    <ImagePicker v-model:busy="busy" v-model="form.avatarId" :label="t('character.avatar')" />
    <div v-if="id" class="links">
      <RouterLink v-if="isUsable('chat')" class="act" :to="featureRoute('chat', 'room', { with: id })">{{ t('character.chat') }}</RouterLink>
      <button type="button" class="act" :aria-pressed="isMain" :disabled="isMain" @click="setMainCharacter(id)">{{ t(isMain ? 'character.isMain' : 'character.setMain') }}</button>
    </div>
    <p v-if="id" class="hint">{{ t('character.mainHint') }}</p>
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
  .act:not(:disabled):hover { border-color: currentColor; }
  .act:disabled { opacity: 0.75; }
}
</style>
