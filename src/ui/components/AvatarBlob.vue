<script setup lang="ts">
// 頭像：沒有圖片時用一團夢幻漸層代替；套組可以用 --avatar-1～6 換掉。
import { computed } from 'vue'
import { useAssetUrl } from '@/core/assets'

const GRADIENTS = [
  'radial-gradient(circle at 30% 30%, #C9D6FF 0, #5C78D6 55%, #1E2A5C 100%)',
  'linear-gradient(170deg, #FFE3EE 0%, #8FA6F0 55%, #2B3A78 100%)',
  'radial-gradient(circle at 70% 65%, #FFF4D6 0, #6F86D6 40%, #18224E 100%)',
  'linear-gradient(200deg, #3A4B8E 0%, #9FB6FF 60%, #E8F1FF 100%)',
  'radial-gradient(circle at 40% 75%, #FFD6E8 0, #7A8CE0 45%, #1B2550 100%)',
  'radial-gradient(circle at 60% 25%, #FFFFFF 0, #A8C0FF 25%, #2B3A78 85%)',
]

const props = withDefaults(defineProps<{ seed?: number; src?: string; assetId?: string; size?: number; shape?: 'round' | 'soft'; muted?: boolean }>(), {
  seed: 0, size: 46, shape: 'soft', muted: false,
})
const asset = useAssetUrl(() => props.assetId)
const placeholder = computed(() => {
  const i = props.seed % GRADIENTS.length
  return `var(--avatar-${i + 1}, ${GRADIENTS[i]})`
})
const bg = computed(() => (props.src || asset.value ? `center / cover url("${props.src || asset.value}")` : placeholder.value))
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
