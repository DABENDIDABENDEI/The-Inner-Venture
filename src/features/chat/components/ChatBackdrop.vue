<script setup lang="ts">
// 聊天背景，鋪在整個畫面最後面。
import { computed } from 'vue'
import { useAssetUrl } from '@/core/assets'
import { PHOTO, type ChatLook } from '../looks'

const props = defineProps<{ look: ChatLook }>()
const photo = useAssetUrl(() => (props.look.backdrop === PHOTO ? props.look.photoId : undefined))
const image = computed(() => (photo.value ? { backgroundImage: `url("${photo.value}")` } : undefined))
</script>

<template>
  <div class="backdrop" data-part="chat-backdrop" :data-state="look.backdrop" :style="image" aria-hidden="true" />
</template>

<style scoped>
@layer features {
  .backdrop { position: fixed; inset: 0; z-index: -1; pointer-events: none; }
}
</style>
