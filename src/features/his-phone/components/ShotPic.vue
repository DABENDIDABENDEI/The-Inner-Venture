<script setup lang="ts">
// 相簿裡的一張：你傳給他的是真的照片，他自己拍的照畫面內容配一張小插圖。
import { computed } from 'vue'
import { useAssetUrl } from '@/core/assets'
import { sceneOf } from '@/core/scenes'
import { SceneArt } from '@/ui'
import type { AlbumShot } from '../types'

const props = defineProps<{ shot: AlbumShot }>()
const url = useAssetUrl(() => props.shot.assetId)
const scene = computed(() => sceneOf(props.shot.what))
</script>

<template>
  <span v-if="shot.assetId" class="pic" :style="url ? { backgroundImage: `url(&quot;${url}&quot;)` } : undefined" />
  <SceneArt v-else class="pic" :scene="scene" />
</template>

<style scoped>
@layer features {
  .pic { display: block; width: 100%; height: 100%; background-color: var(--row-bg); background-position: center; background-size: cover; }
}
</style>
