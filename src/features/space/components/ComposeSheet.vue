<script setup lang="ts">
// 發動態：寫字、挑最多三張照片（先用漸層代替）、發佈。
import { ref } from 'vue'
import { useI18n } from '@/core/i18n'
import { BottomSheet, GlassButton, TextField } from '@/ui'
import SpacePhoto from './SpacePhoto.vue'

const open = defineModel<boolean>('open', { required: true })
const emit = defineEmits<{ publish: [text: string, photos: number[]] }>()
const { t } = useI18n()
const text = ref('')
const photos = ref<number[]>([])
const MAX = 3

function toggle(tone: number): void {
  const i = photos.value.indexOf(tone)
  if (i >= 0) photos.value.splice(i, 1)
  else if (photos.value.length < MAX) photos.value.push(tone)
}
function submit(): void {
  if (!text.value.trim()) return
  emit('publish', text.value.trim(), [...photos.value])
  clear()
}
function clear(): void {
  text.value = ''
  photos.value = []
}
</script>

<template>
  <BottomSheet v-model:open="open" :title="t('space.compose')" :dirty="!!text.trim() || photos.length > 0" :save-text="t('space.publish')" @save="submit" @discard="clear">
    <div class="form">
      <TextField v-model="text" multiline :rows="4" :label="t('space.compose')" :placeholder="t('space.placeholder')" />
      <span class="pick-label">{{ t('space.pickPhotos', { n: MAX }) }}</span>
      <div class="pick">
        <button v-for="tone in 6" :key="tone" type="button" class="opt" :aria-pressed="photos.includes(tone - 1)" :aria-label="t('space.photoN', { n: tone })" @click="toggle(tone - 1)">
          <SpacePhoto :tone="tone - 1" />
          <span v-if="photos.includes(tone - 1)" class="num">{{ photos.indexOf(tone - 1) + 1 }}</span>
        </button>
      </div>
    </div>
    <template #actions>
      <GlassButton block :disabled="!text.trim()" @click="submit">{{ t('space.publish') }}</GlassButton>
    </template>
  </BottomSheet>
</template>

<style scoped>
@layer features {
  .form { display: flex; flex-direction: column; gap: 12px; padding-bottom: 8px; }
  .pick-label { font-size: 12px; opacity: 0.75; }
  .pick { display: grid; grid-template-columns: repeat(6, 1fr); gap: 6px; }
  .opt { position: relative; border-radius: 12px; }
  .opt[aria-pressed='true'] { outline: 2px solid var(--accent); outline-offset: 1px; }
  .num {
    position: absolute; right: 3px; top: 3px; width: 16px; height: 16px; border-radius: 50%; font-size: 10px; line-height: 16px; text-align: center;
    background: var(--badge-bg); color: var(--badge-text);
  }
}
</style>
