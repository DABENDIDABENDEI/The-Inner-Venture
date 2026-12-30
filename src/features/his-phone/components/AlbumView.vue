<script setup lang="ts">
// 他的相簿：三欄方格；點開看大圖、畫面裡有什麼和他寫的備註。
import { nextTick, ref } from 'vue'
import { useI18n } from '@/core/i18n'
import { ModalDialog } from '@/ui'
import { useWhen } from '../composables/useWhen'
import type { AlbumShot } from '../types'
import ShotPic from './ShotPic.vue'

const props = defineProps<{ items: AlbumShot[] }>()
const { t } = useI18n()
const when = useWhen()
const shown = ref<AlbumShot>()
const open = ref(false)
const titleOf = (s?: AlbumShot): string => s?.note || s?.what || t('his-phone.fromYou')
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
    <button v-for="s in items" :key="s.id" type="button" class="shot" :aria-label="titleOf(s)" @click="view(s)"><ShotPic :shot="s" /></button>
  </div>
  <ModalDialog v-model:open="open" :title="titleOf(shown)" :confirm-text="t('his-phone.nextShot')" :cancel-text="t('his-phone.close')" @confirm="next">
    <template v-if="shown">
      <div class="big" :class="{ real: shown.assetId }"><ShotPic :key="shown.id" :shot="shown" /></div>
      <p v-if="shown.note && shown.what" class="what">{{ shown.what }}</p>
      <p class="date">{{ when(shown.at) }}</p>
    </template>
  </ModalDialog>
</template>

<style scoped>
@layer features {
  .grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 4px; border-radius: 18px; overflow: hidden; }
  @container phone (min-width: 700px) { .grid { grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); } }
  .shot { aspect-ratio: 1; display: block; padding: 0; overflow: hidden; }
  .big { width: 100%; aspect-ratio: 16 / 9; border-radius: 14px; overflow: hidden; }
  .big.real { aspect-ratio: 1; }
  .what { margin-top: 10px; font-size: 13.5px; line-height: 1.6; text-align: center; }
  .date { margin-top: 6px; font-size: 11px; opacity: 0.7; text-align: center; }
}
</style>
