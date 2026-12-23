<script setup lang="ts">
import { onUnmounted, ref } from 'vue'
import { useI18n } from '@/core/i18n'
import { prepareImage } from '@/core/assets'
import GlassButton from './GlassButton.vue'

defineProps<{ label: string }>()
const model = defineModel<string>()
const busy = defineModel<boolean>('busy', { default: false })
const { t } = useI18n()
const input = ref<HTMLInputElement>()
const failed = ref(false)
let release: (() => void) | undefined
let active = true
onUnmounted(() => { active = false; release?.() })

async function pick(): Promise<void> {
  const file = input.value?.files?.[0]
  if (!file) return
  input.value!.value = ''
  failed.value = false
  busy.value = true
  try {
    const next = await prepareImage(file)
    if (!active) return next.release()
    release?.()
    release = next.release
    model.value = next.id
  } catch {
    failed.value = true
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <div class="picker">
    <input ref="input" hidden type="file" accept="image/png,image/jpeg,image/webp" :aria-label="label" @change="pick" />
    <GlassButton variant="ghost" :disabled="busy" @click="input?.click()">{{ busy ? t('common.loading') : label }}</GlassButton>
    <GlassButton v-if="model" variant="ghost" :disabled="busy" @click="model = undefined; failed = false">{{ t('common.clearImage') }}</GlassButton>
    <small v-if="failed" role="alert">{{ t('common.badImage') }}</small>
  </div>
</template>

<style scoped>
@layer components {
  .picker { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; }
  .picker small { width: 100%; text-align: center; line-height: 1.6; }
}
</style>
