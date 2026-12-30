<script setup lang="ts">
// 相簿裡的一張：你傳給他的是真的照片；他自己拍的照畫面內容畫：風景整張畫，東西用小插圖。
import { computed } from 'vue'
import { useAssetUrl } from '@/core/assets'
import { hashOf, sceneOf } from '@/core/scenes'
import { SceneArt } from '@/ui'
import { shotTone, viewOf } from '../logic/wall'
import type { AlbumShot } from '../types'
import ViewArt from './ViewArt.vue'

const props = defineProps<{ shot: AlbumShot }>()
const url = useAssetUrl(() => props.shot.assetId)
const view = computed(() => viewOf(props.shot.what))
</script>

<template>
  <span v-if="shot.assetId" class="pic" :style="url ? { backgroundImage: `url(&quot;${url}&quot;)` } : undefined" />
  <span v-else class="pic" :data-tone="shotTone(shot.what)">
    <ViewArt v-if="view" :view="view" photo :seed="hashOf(shot.what)" />
    <SceneArt v-else class="thing" :scene="sceneOf(shot.what)" />
  </span>
</template>

<style scoped>
@layer features {
  .pic { position: relative; display: block; width: 100%; height: 100%; overflow: hidden; background-color: rgb(var(--his-text-rgb) / 0.08); background-position: center; background-size: cover; }
  .thing { background: radial-gradient(circle at 50% 46%, var(--his-sky-3), var(--his-sky-2) 78%); }
  .thing :deep(.fig) { fill: var(--his-glow); }
  .thing :deep(.ears) { stroke: var(--his-glow); }
  .thing :deep(.cloud) { fill: var(--his-glow); }
  .thing :deep(:is(.soft, .mid)) { fill: var(--his-mid); opacity: 0.45; }
  .thing :deep(.top) { fill: var(--his-accent); }
  .thing :deep(:is(.line, .pen)) { stroke: var(--his-near); opacity: 0.75; }
  /* 一點點暗角，像真的照片。 */
  .pic::after { content: ''; position: absolute; inset: 0; background: radial-gradient(circle at 50% 45%, transparent 55%, rgb(var(--his-shade-rgb) / 0.28)); }
}
</style>
