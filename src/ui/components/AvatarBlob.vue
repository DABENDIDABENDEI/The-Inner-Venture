<script setup lang="ts">
// 頭像：沒有圖片時用一團夢幻漸層代替。
import { computed } from 'vue'
import { useAssetUrl } from '@/core/assets'
import { gradientOf } from '../avatar'

const props = withDefaults(defineProps<{ seed?: number; src?: string; assetId?: string; size?: number; shape?: 'round' | 'soft'; muted?: boolean }>(), {
  seed: 0, size: 46, shape: 'soft', muted: false,
})
const asset = useAssetUrl(() => props.assetId)
const bg = computed(() => (props.src || asset.value ? `center / cover url("${props.src || asset.value}")` : gradientOf(props.seed)))
</script>

<template>
  <span
    data-part="avatar" :data-state="muted ? 'muted' : undefined" class="avatar" :class="shape" aria-hidden="true"
    :style="{ width: `${size}px`, height: `${size}px`, background: bg }"
  />
</template>

<style scoped>
@layer components {
  .avatar { display: block; flex: none; border: 1px solid rgb(var(--ink-rgb) / 0.5); box-shadow: 0 0 8px rgb(var(--halo-rgb) / 0.45); }
  .round { border-radius: 50%; }
  .soft { border-radius: 30%; }
  .avatar[data-state='muted'] { filter: grayscale(1) brightness(0.8); opacity: 0.75; }
}
</style>
