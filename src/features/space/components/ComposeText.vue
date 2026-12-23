<script setup lang="ts">
// 寫字的地方：沒有框，跟著內容長高。選了底色就直接寫在底色上。
import { nextTick, ref, watch } from 'vue'
import { useI18n } from '@/core/i18n'
import type { Paper } from '../types'
import PaperBlock from './PaperBlock.vue'

const text = defineModel<string>({ required: true })
const props = defineProps<{ paper?: Paper }>()
const { t } = useI18n()
const box = ref<HTMLTextAreaElement>()
function fit(): void {
  const el = box.value
  if (!el) return
  el.style.height = 'auto'
  el.style.height = `${el.scrollHeight}px`
}
watch([text, box, () => props.paper], () => { void nextTick(fit) }, { immediate: true })
</script>

<template>
  <component :is="paper ? PaperBlock : 'div'" :paper="paper" :text="text" class="write" :class="{ on: paper }">
    <textarea ref="box" v-model="text" rows="3" :aria-label="t('space.compose')" :placeholder="t('space.placeholder')" />
  </component>
</template>

<style scoped>
@layer features {
  .on { border-radius: 20px; }
  textarea { display: block; width: 100%; min-height: 96px; padding: 4px 2px; border: 0; outline: none; resize: none; overflow: hidden; background: none; font: inherit; font-size: 17px; line-height: 1.7; color: inherit; text-shadow: none; }
  .on textarea { min-height: 0; text-align: center; font-size: inherit; line-height: inherit; }
  textarea::placeholder { color: inherit; opacity: 0.6; }
}
</style>
