<script setup lang="ts">
// 引用的那一句：氣泡最上面，或輸入框上面（closable，可以取消）。點了跳回原本那句。
import { useAssetUrl } from '@/core/assets'
import { useI18n } from '@/core/i18n'
import { Icon } from '@/ui'
import type { ShownQuote } from '../composables/useQuote'
import StickerImage from './StickerImage.vue'

const props = defineProps<{ quote: ShownQuote; closable?: boolean }>()
defineEmits<{ jump: []; close: [] }>()
const { t } = useI18n()
const image = useAssetUrl(() => props.quote.imageId)
</script>

<template>
  <div class="quote" :data-bar="closable || undefined">
    <button type="button" class="to" data-role="quote" :aria-label="t('chat.quote.jump', { name: quote.name, text: quote.text })" @click.stop="$emit('jump')" @keydown.enter.stop>
      <span class="words"><span class="by">{{ quote.name }}</span><span class="text">{{ quote.text }}</span></span>
      <StickerImage v-if="quote.sticker" :sticker="{ ...quote.sticker, imageId: quote.imageId }" quiet class="pic" />
      <img v-else-if="image" :src="image" alt="" class="pic">
    </button>
    <button v-if="closable" type="button" class="close" :aria-label="t('chat.quote.cancel')" @click="$emit('close')"><Icon name="close" :size="16" /></button>
  </div>
</template>

<style scoped>
@layer features {
  .quote { position: relative; min-width: 0; display: flex; align-items: center; border-radius: 10px; overflow: hidden; background: color-mix(in srgb, currentColor 9%, transparent); font-size: 0.84em; line-height: 1.45; }
  .quote::before { content: ''; position: absolute; inset-block: 0; inset-inline-start: 0; width: 3px; background: currentColor; opacity: 0.35; }
  .to { flex: 1; min-width: 0; min-height: 38px; display: flex; align-items: center; gap: 10px; padding: 5px 10px 5px 12px; text-align: start; font: inherit; color: inherit; }
  .words { flex: 1; min-width: 0; display: flex; flex-direction: column; }
  .by { font-weight: 600; opacity: 0.85; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .text { opacity: 0.8; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; line-clamp: 2; overflow: hidden; overflow-wrap: anywhere; white-space: normal; }
  .pic { flex: none; width: 36px; height: 36px; object-fit: cover; border-radius: 6px; }
  .close { position: relative; flex: none; width: 40px; align-self: stretch; display: grid; place-items: center; color: inherit; }
  .quote[data-bar] { margin-bottom: 6px; font-size: 13px; }
  .quote[data-bar] .text { -webkit-line-clamp: 1; line-clamp: 1; }
}
</style>
