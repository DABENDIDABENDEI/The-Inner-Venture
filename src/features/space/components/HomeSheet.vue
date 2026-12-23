<script setup lang="ts">
// 佈置主頁：簽名和封面（內建幾款，或自己的圖）。每個身分各存一份。
import { reactive, ref, watch } from 'vue'
import { useI18n } from '@/core/i18n'
import { BottomSheet, GlassButton, TextField, showToast, useDraft } from '@/ui'
import ImagePicker from '@/ui/components/ImagePicker.vue'
import { spaceRepo } from '../logic/life'
import { COVERS, coverOf } from '../logic/look'
import type { HomePatch, SpaceHome } from '../types'
import SpacePhoto from './SpacePhoto.vue'

const open = defineModel<boolean>('open', { required: true })
const props = defineProps<{ home: SpaceHome }>()
const { t } = useI18n()
const form = reactive<HomePatch>({ sign: '', cover: 0, coverId: undefined })
const { dirty, mark } = useDraft(() => form)
const busy = ref(false)
watch(open, (on) => {
  if (!on) return
  const { sign, cover, coverId } = props.home
  Object.assign(form, { sign, cover, coverId })
  mark()
})
function choose(n: number): void {
  form.cover = n
  form.coverId = undefined
}
async function save(): Promise<void> {
  try {
    await (await spaceRepo()).saveHome({ sign: form.sign?.trim(), cover: form.cover, coverId: form.coverId })
    open.value = false
  } catch { showToast(t('common.error'), 'error') }
}
</script>

<template>
  <BottomSheet v-model:open="open" :title="t('space.editHome')" :dirty="dirty" @save="save">
    <div class="form">
      <TextField v-model="form.sign" :label="t('space.sign')" :placeholder="t('space.signPh')" />
      <span class="label">{{ t('space.cover') }}</span>
      <SpacePhoto v-if="form.coverId" class="own" :asset-id="form.coverId" />
      <div class="covers">
        <button v-for="n in COVERS" :key="n" type="button" class="one" :aria-pressed="!form.coverId && form.cover === n - 1" :aria-label="t('space.coverN', { n })" :style="{ background: coverOf(n - 1) }" @click="choose(n - 1)" />
      </div>
      <ImagePicker v-model="form.coverId" v-model:busy="busy" :label="t('space.ownCover')" />
    </div>
    <template #actions><GlassButton block :disabled="busy" @click="save">{{ t('common.save') }}</GlassButton></template>
  </BottomSheet>
</template>

<style scoped>
@layer features {
  .form { display: flex; flex-direction: column; gap: 12px; padding-bottom: 8px; }
  .label { font-size: 12px; opacity: 0.85; }
  .own { height: 104px; }
  .covers { display: grid; grid-template-columns: repeat(auto-fill, minmax(84px, 1fr)); gap: 8px; }
  .one { height: 52px; border-radius: 14px; border: 1px solid var(--ghost-border); }
  .one[aria-pressed='true'] { outline: 2px solid var(--accent); outline-offset: 2px; }
}
</style>
