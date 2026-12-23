<script setup lang="ts">
// 一張圖：你自己的照片、漸層，或明信片（漸層上寫著畫面裡有什麼）。bare：格子牆裡不寫字。
import { computed } from 'vue'
import { useAssetUrl } from '@/core/assets'
import { sceneTone, toneOf } from '../logic/look'

const props = defineProps<{ tone?: number; assetId?: string; caption?: string; bare?: boolean }>()
const url = useAssetUrl(() => props.assetId)
const bg = computed(() => (url.value ? `center / cover url("${url.value}")` : (props.caption ? sceneTone(props.caption) : toneOf(props.tone ?? 0))))
</script>

<template>
  <span class="ph" data-part="photo" :style="{ background: bg }"><span v-if="caption && !bare" class="cap">{{ caption }}</span></span>
</template>

<style scoped>
@layer features {
  .ph { position: relative; display: flex; align-items: flex-end; width: 100%; height: 100%; min-height: 0; border-radius: 14px; overflow: hidden; border: var(--photo-border, 1px solid rgb(var(--line-rgb) / 0.4)); }
  .cap { width: 100%; padding: 34px 16px 14px; color: rgb(var(--paper-base-rgb)); font-size: 14px; line-height: 1.6; text-align: start; text-shadow: none; background: linear-gradient(transparent, rgb(var(--paper-ink-rgb) / 0.72) 50%); }
}
</style>
