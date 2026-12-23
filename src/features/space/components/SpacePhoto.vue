<script setup lang="ts">
// 一張圖：你自己的照片，或用文字寫的照片（小插圖，下面寫著畫面裡有什麼）。bare：格子牆裡不寫字。
import { computed } from 'vue'
import { useAssetUrl } from '@/core/assets'
import { plainScene, sceneOf } from '../logic/scenes'
import SceneArt from './SceneArt.vue'

const props = defineProps<{ tone?: number; assetId?: string; caption?: string; bare?: boolean }>()
const url = useAssetUrl(() => props.assetId)
const scene = computed(() => (props.caption ? sceneOf(props.caption) : plainScene(props.tone ?? 0)))
</script>

<template>
  <span v-if="assetId" class="ph" data-part="photo" :style="url ? { backgroundImage: `url(&quot;${url}&quot;)` } : undefined" />
  <span v-else class="ph scene" data-part="photo"><span class="pic"><SceneArt :scene="scene" /></span><span v-if="caption && !bare" class="cap">{{ caption }}</span></span>
</template>

<style scoped>
@layer features {
  .ph { display: block; width: 100%; height: 100%; min-height: 0; border-radius: 14px; overflow: hidden; border: var(--photo-border, 1px solid var(--hairline)); background: var(--row-bg) center / cover no-repeat; }
  .scene { display: flex; flex-direction: column; border: 1px solid var(--hairline); }
  .pic { flex: 1; min-height: 0; }
  .cap { flex: none; padding: 10px 14px 12px; color: var(--text-soft); font-size: 14px; line-height: 1.6; text-align: start; text-shadow: none; overflow-wrap: anywhere; }
}
</style>
