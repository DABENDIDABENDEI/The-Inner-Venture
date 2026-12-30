<script setup lang="ts">
// 他的桌布：你傳給他的照片，或照他寫的桌布畫一張。鎖屏輸入密碼、桌面有小工具時壓暗一點。
import { computed } from 'vue'
import { useAssetUrl } from '@/core/assets'
import { hashOf } from '@/core/scenes'
import { wallOf } from '../logic/wall'
import type { Look } from '../types'
import ViewArt from './ViewArt.vue'

const props = defineProps<{ id: string; look?: Look; dim?: boolean }>()
const url = useAssetUrl(() => props.look?.assetId)
const view = computed(() => wallOf(props.id, props.look))
</script>

<template>
  <div class="wall" data-part="his-wall" :data-dim="dim || undefined" aria-hidden="true">
    <span v-if="look?.assetId && url" class="photo" :style="{ backgroundImage: `url(&quot;${url}&quot;)` }" />
    <ViewArt v-else :view="view" :seed="hashOf(id)" />
  </div>
</template>

<style scoped>
@layer features {
  .wall { position: absolute; inset: 0; overflow: hidden; background: var(--his-near); }
  .wall > * { position: absolute; inset: 0; transition: filter 0.35s ease, transform 0.5s cubic-bezier(.2, .8, .2, 1); }
  .photo { background-position: center; background-size: cover; }
  .wall::after { content: ''; position: absolute; inset: 0; background: linear-gradient(180deg, rgb(var(--his-shade-rgb) / 0.34), transparent 34%, transparent 62%, rgb(var(--his-shade-rgb) / 0.3)); transition: background-color 0.35s ease; }
  .wall[data-dim]::after { background-color: rgb(var(--his-shade-rgb) / 0.42); }
  .wall[data-dim] > * { filter: blur(18px); transform: scale(1.12); }
}
</style>
