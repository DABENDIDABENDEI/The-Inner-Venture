<script setup lang="ts">
// 製作美化包的「桌布」：淺色、深色各一張照片，和照片上蓋多濃的背景色。
import { computed } from 'vue'
import { useI18n } from '@/core/i18n'
import { Icon, RangeField } from '@/ui'
import type { PackDraft } from '../../composables/usePackDraft'
import { darkPalette, pictureUrl } from '../../packs/mine'
import UploadButton from './UploadButton.vue'

const draft = defineModel<PackDraft>({ required: true })
defineProps<{ upload: (k: 'day' | 'night', file: File) => Promise<void> }>()
const { t } = useI18n()
const slots = computed(() => {
  const { day, night } = draft.value.photo
  return ([['day', day ?? night, draft.value.light.paper], ['night', night ?? day, darkPalette(draft.value).paper]] as const)
    .map(([k, id, paper]) => ({ k, own: !!draft.value.photo[k], style: { background: id ? `url("${pictureUrl(id)}") center / cover` : paper } }))
})
</script>

<template>
  <div class="two">
    <div v-for="s in slots" :key="s.k" class="slot">
      <UploadButton class="pic" :style="s.style" :pick="(file) => upload(s.k, file)" :label="t('shell.studio.photoFor', { name: t(`shell.studio.${s.k}`) })">
        <span class="chip"><Icon name="image" :size="15" />{{ t(s.own ? 'shell.studio.change' : 'shell.studio.choosePhoto') }}</span>
      </UploadButton>
      <div class="under">
        <span>{{ t(`shell.studio.${s.k}`) }}</span>
        <button v-if="s.own" type="button" class="mini" @click="delete draft.photo[s.k]">{{ t('shell.studio.useDefault') }}</button>
      </div>
    </div>
  </div>
  <p class="note">{{ t('shell.maker.onePhoto') }}</p>
  <RangeField v-if="draft.photo.day || draft.photo.night" v-model="draft.veil" :label="t('shell.maker.veil')" :min="0" :max="90" unit="%" />
</template>

<style scoped>
@layer components {
  .two { display: grid; grid-template-columns: repeat(2, minmax(0, 150px)); justify-content: center; gap: 16px; }
  .slot { display: flex; flex-direction: column; gap: 8px; }
  .pic { width: 100%; height: 180px; display: grid; place-items: center; border-radius: 20px; border: 1px solid var(--ghost-border); }
  .chip { min-height: 34px; padding: 0 13px; display: flex; align-items: center; gap: 6px; border-radius: 17px; border: 1px solid var(--ghost-border); background: var(--glass-solid); color: var(--text); font-size: 12.5px; }
  .under { min-height: 32px; display: flex; align-items: center; justify-content: space-between; gap: 6px; font-size: 13px; }
  .mini { height: 32px; padding: 0 14px; border: 1px solid var(--ghost-border); border-radius: 16px; background: var(--ghost-bg); font-size: 12.5px; color: inherit; }
  .note { font-size: 12.5px; color: var(--text-soft); text-align: center; }
}
</style>
