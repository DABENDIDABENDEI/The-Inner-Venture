<script setup lang="ts">
// 一張表情包：內建的、上傳的或網路上的。讀不到圖時顯示名稱。
import { computed, ref, watch } from 'vue'
import { useAssetUrl } from '@/core/assets'
import type { Sticker } from '../data/stickers'
import { stickerTag } from '../logic/sticker'
import { STICKER_ART } from '../stickers'

/** quiet：旁邊已經有名稱，不用再念一次。 */
const props = defineProps<{ sticker: Omit<Sticker, 'id'>; quiet?: boolean }>()
const asset = useAssetUrl(() => props.sticker.imageId)
const src = computed(() => (props.sticker.art ? STICKER_ART[props.sticker.art] : props.sticker.url) || asset.value)
const broken = ref(false)
watch(src, () => { broken.value = false })
</script>

<template>
  <img v-if="src && !broken" :src="src" :alt="quiet ? '' : stickerTag(sticker.name)" class="art" draggable="false" loading="lazy" referrerpolicy="no-referrer" @error="broken = true">
  <span v-else class="art none">{{ stickerTag(sticker.name) }}</span>
</template>

<style scoped>
@layer features {
  .art { display: block; object-fit: contain; }
  .none { display: grid; place-items: center; font-size: 12px; line-height: 1.4; text-align: center; overflow: hidden; color: var(--text-soft); }
}
</style>
