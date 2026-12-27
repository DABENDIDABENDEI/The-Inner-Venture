<script setup lang="ts">
// 選一張圖片的按鈕。讀圖時停用；讀不到時提示。
import { ref } from 'vue'
import { useI18n } from '@/core/i18n'
import { showToast } from '@/ui'

const props = defineProps<{ pick: (file: File) => Promise<void>; label?: string }>()
const { t } = useI18n()
const input = ref<HTMLInputElement>()
const busy = ref(false)

async function read(): Promise<void> {
  const file = input.value?.files?.[0]
  if (!file) return
  input.value!.value = ''
  busy.value = true
  try { await props.pick(file) } catch { showToast(t('common.badImage'), 'error') } finally { busy.value = false }
}
</script>

<template>
  <button type="button" :disabled="busy" :aria-busy="busy" :aria-label="label" @click="input?.click()">
    <slot />
    <input ref="input" hidden type="file" accept="image/png,image/jpeg,image/webp" :aria-label="label ?? t('shell.edit.upload')" @click.stop @change="read">
  </button>
</template>

<style scoped>
@layer components {
  button:disabled { opacity: 0.5; }
}
</style>
