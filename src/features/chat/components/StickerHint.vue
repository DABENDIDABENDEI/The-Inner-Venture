<script setup lang="ts">
// 打的字剛好是表情包的名稱時，輸入框上面出現的那幾張。
import { useI18n } from '@/core/i18n'
import type { Sticker } from '../data/stickers'
import StickerImage from './StickerImage.vue'

defineProps<{ list: Sticker[] }>()
defineEmits<{ pick: [sticker: Sticker] }>()
const { t } = useI18n()
</script>

<template>
  <div class="hits" role="group" :aria-label="t('chat.sticker.hint')">
    <button v-for="x in list" :key="x.id" type="button" class="hit" :data-hint="x.id" :aria-label="t('chat.sticker.send', { name: x.name })" @click="$emit('pick', x)"><StickerImage :sticker="x" quiet class="face" /></button>
  </div>
</template>

<style scoped>
@layer features {
  .hits { display: flex; gap: 6px; margin: -2px 0 6px; }
  .hit { width: 62px; height: 62px; padding: 4px; border: 1px solid var(--hairline); border-radius: 16px; background: var(--row-bg); }
  .hit:active { transform: scale(0.95); }
  .face { width: 100%; height: 100%; }
}
</style>
