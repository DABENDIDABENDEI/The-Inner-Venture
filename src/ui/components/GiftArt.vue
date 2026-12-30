<script setup lang="ts">
// 禮物的插圖。art 沒有這一張時用通用的那張；名稱寫在旁邊的文字裡，圖本身不唸。
import { giftSrc } from '@/core/gifts'

withDefaults(defineProps<{ art?: string; size?: number }>(), { size: 64 })
</script>

<template><img class="gift" data-part="gift-art" :src="giftSrc(art)" :width="size" :height="size" alt="" draggable="false"></template>

<style scoped>
@layer components { .gift { display: block; flex: none; object-fit: contain; user-select: none; } }
</style>
