<script setup lang="ts">
// 一張圖：你自己的照片、漸層，或明信片（漸層上寫著畫面裡有什麼）。
import { computed } from 'vue'
import { useAssetUrl } from '@/core/assets'
import { sceneTone, toneOf } from '../logic/look'

const props = defineProps<{ tone?: number; assetId?: string; caption?: string }>()
const url = useAssetUrl(() => props.assetId)
const bg = computed(() => (url.value ? `center / cover url("${url.value}")` : (props.caption ? sceneTone(props.caption) : toneOf(props.tone ?? 0))))
</script>

<template>
  <span class="ph" data-part="photo" :style="{ background: bg }"><span v-if="caption" class="cap">{{ caption }}</span></span>
</template>

<style scoped>
@layer features {
  .ph { position: relative; display: flex; align-items: flex-end; width: 100%; height: 100%; min-height: 0; border-radius: 14px; overflow: hidden; border: var(--photo-border, 1px solid rgb(var(--line-rgb) / 0.4)); }
  .cap { width: 100%; padding: 26px 14px 12px; font-size: 12.5px; line-height: 1.6; text-align: start; background: linear-gradient(transparent, rgb(var(--well-rgb) / 0.62) 55%); }
}
</style>
