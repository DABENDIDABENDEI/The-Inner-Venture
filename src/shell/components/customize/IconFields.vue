<script setup lang="ts">
// 「圖示」分頁：線條圖示或自訂圖片、上傳、填滿／置中、透明度。
import { computed, ref } from 'vue'
import { useI18n } from '@/core/i18n'
import { Icon, showToast } from '@/ui'
import RangeField from './RangeField.vue'
import ArtPicker from './ArtPicker.vue'
import SegPick from './SegPick.vue'
import { shrinkImage } from '../../customize/images'
import type { ItemStyle } from '../../customize/styleModel'

const props = defineProps<{ value: ItemStyle; widget?: boolean }>()
const emit = defineEmits<{ set: [patch: Partial<ItemStyle>] }>()
const { t } = useI18n()
const busy = ref(false)
const src = computed({ get: () => props.value.src, set: (v: ItemStyle['src']) => emit('set', { src: v }) })
const fit = computed({ get: () => props.value.fit, set: (v: ItemStyle['fit']) => emit('set', { fit: v }) })
const imgOp = computed({ get: () => props.value.imgOp, set: (v: number) => emit('set', { imgOp: v }) })
const art = computed({ get: () => props.value.art, set: (v: string) => emit('set', { art: v, src: 'line' }) })
const srcs = computed(() => [{ v: 'line' as const, label: t(props.widget ? 'shell.edit.srcNone' : 'shell.edit.srcArt') }, { v: 'img' as const, label: t('shell.edit.srcImg') }])
const fits = computed(() => [{ v: 'cover' as const, label: t('shell.edit.fitCover') }, { v: 'center' as const, label: t('shell.edit.fitCenter') }])

async function onFile(e: Event): Promise<void> {
  const file = (e.target as HTMLInputElement).files?.[0]
  if (!file) return
  busy.value = true
  try {
    emit('set', { img: await shrinkImage(file, props.widget ? 720 : 256), src: 'img' })
  } catch {
    showToast(t('shell.edit.uploadFailed'))
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <div class="row"><span>{{ t('shell.edit.src') }}</span><SegPick v-model="src" :options="srcs" :label="t('shell.edit.src')" /></div>
  <ArtPicker v-if="!widget && src === 'line'" v-model="art" />
  <template v-else-if="src === 'img'">
    <label class="drop" data-part="upload">
      <Icon name="upload" :size="22" />
      <span>{{ busy ? t('common.loading') : value.img ? t('shell.edit.uploaded') : t('shell.edit.upload') }}</span>
      <span class="hint">{{ t('shell.edit.uploadHint') }}</span>
      <input type="file" accept="image/*" class="file" @change="onFile">
    </label>
    <div v-if="!widget" class="row"><span>{{ t('shell.edit.fit') }}</span><SegPick v-model="fit" :options="fits" :label="t('shell.edit.fit')" /></div>
    <RangeField v-model="imgOp" :label="t('shell.edit.imgOp')" :min="10" :max="100" :step="5" unit="%" />
  </template>
</template>

<style scoped>
@layer components {
  .row { display: flex; align-items: center; justify-content: space-between; font-size: 12.5px; }
  .drop {
    position: relative; height: 96px; border: 1px dashed var(--ghost-border); border-radius: 22px; background: var(--ghost-bg);
    display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px; cursor: pointer; font-size: 12.5px;
  }
  .hint { font-size: 10.5px; opacity: 0.7; }
  .file { position: absolute; width: 1px; height: 1px; opacity: 0; overflow: hidden; }
  .drop:focus-within { outline: 2px solid var(--accent); outline-offset: 2px; }
}
</style>
