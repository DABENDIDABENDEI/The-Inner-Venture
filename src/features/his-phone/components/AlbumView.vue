<script setup lang="ts">
// 他的相簿：三欄方格；點開看大圖和他寫的備註。
import { nextTick, ref } from 'vue'
import { useI18n } from '@/core/i18n'
import { ModalDialog } from '@/ui'
import type { AlbumShot } from '../types'

const props = defineProps<{ items: AlbumShot[] }>()
const { t } = useI18n()
const TONES = [
  'radial-gradient(circle at 40% 35%, #FFE3EE 0, #8FA6F0 55%, #1E2A5C 100%)',
  'linear-gradient(170deg, #FFD9B8 0%, #F7A8C8 45%, #5C6FB8 100%)',
  'linear-gradient(200deg, #3A4B8E 0%, #FFB8A8 70%, #FFE9C9 100%)',
  'radial-gradient(circle at 60% 30%, #FFFFFF 0, #C9D6FF 30%, #3A4B8E 100%)',
  'linear-gradient(180deg, #1B2340 0%, #4A5C9E 60%, #9AB0F0 100%)',
  'radial-gradient(circle at 50% 60%, #FFF4D6 0, #F2C79B 35%, #8A6FB8 100%)',
]
const shown = ref<AlbumShot>()
const open = ref(false)
const view = (s: AlbumShot): void => { shown.value = s; open.value = true }
/** 彈窗按確認會自己關掉，所以換下一張之後再打開 */
function next(): void {
  const i = props.items.findIndex((x) => x.id === shown.value?.id)
  const n = props.items[(i + 1) % props.items.length]
  void nextTick(() => view(n))
}
</script>

<template>
  <div class="grid">
    <button v-for="s in items" :key="s.id" type="button" class="shot" :style="{ background: TONES[s.tone % TONES.length] }" :aria-label="s.caption" @click="view(s)" />
  </div>
  <ModalDialog v-model:open="open" :title="shown?.caption ?? ''" :confirm-text="t('his-phone.nextShot')" :cancel-text="t('his-phone.close')" @confirm="next">
    <div v-if="shown" class="big" :style="{ background: TONES[shown.tone % TONES.length] }" />
    <p v-if="shown" class="date">{{ shown.date }}</p>
  </ModalDialog>
</template>

<style scoped>
@layer features {
  .grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 4px; border-radius: 18px; overflow: hidden; }
  .shot { aspect-ratio: 1; display: block; }
  .big { width: 100%; aspect-ratio: 4 / 5; border-radius: 14px; }
  .date { margin-top: 8px; font-size: 11px; opacity: 0.7; text-align: center; }
}
</style>
