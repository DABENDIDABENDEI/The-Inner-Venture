<script setup lang="ts">
// 分享小卡左邊的封面：圖片、漸層，或只有圖示（日記、信件這種沒有封面的）。
import type { IconName } from '../icons/paths'
import AvatarBlob from './AvatarBlob.vue'
import Icon from './Icon.vue'

withDefaults(defineProps<{ seed?: number; src?: string; icon?: string; size?: number }>(), { size: 42 })
</script>

<template>
  <AvatarBlob v-if="src || seed !== undefined || !icon" :seed="seed ?? 2" :src="src" :size="size" />
  <span v-else class="ic" :style="{ width: `${size}px`, height: `${size}px` }"><Icon :name="icon as IconName" :size="Math.round(size * 0.52)" /></span>
</template>

<style scoped>
@layer components { .ic { flex: none; display: grid; place-items: center; border-radius: 13px; background: var(--accent-soft); color: var(--accent); } }
</style>
