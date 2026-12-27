<script setup lang="ts">
// 選一張圖的按鈕。圖先放在記憶體，保存裝扮時才存起來；離開裝扮頁時由外層放掉（release）。
import { ref } from 'vue'
import { prepareImage } from '@/core/assets'
import { useI18n } from '@/core/i18n'
import { showToast } from '@/ui'

defineOptions({ inheritAttrs: false })
/** edge：最長邊縮到多少。gif：也可以選 GIF。 */
const props = defineProps<{ edge: number; gif?: boolean }>()
const emit = defineEmits<{ pick: [picked: { id: string; release: () => void }] }>()
const { t } = useI18n()
const file = ref<HTMLInputElement>()

async function upload(): Promise<void> {
  const picked = file.value?.files?.[0]
  if (!picked) return
  file.value!.value = ''
  try { emit('pick', await prepareImage(picked, props.edge, props.gif)) } catch { showToast(t(props.gif ? 'chat.look.mine.badImage' : 'common.badImage'), 'error') }
}
</script>

<template>
  <button type="button" v-bind="$attrs" @click="file?.click()"><slot /></button>
  <input ref="file" hidden type="file" :accept="`image/png,image/jpeg,image/webp${gif ? ',image/gif' : ''}`" :aria-label="t('chat.look.upload')" @change="upload">
</template>
