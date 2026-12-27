<script setup lang="ts">
// 桌布：一片素色，沒有裝飾圖案；玻璃是漸層加幾道柔光。放了自己的照片就用照片。顏色全部來自主題變數，使用者可以用 CSS 換掉。
import { computed } from 'vue'
import { resolvedTheme } from '@/core/theme'
import { appPack, wallpaper } from '../customize/store'

const photo = computed(() => (resolvedTheme.value === 'dark' ? wallpaper.night : wallpaper.day))
</script>

<template>
  <div data-part="wallpaper" class="wall" aria-hidden="true">
    <span v-if="photo" class="photo" :style="{ backgroundImage: `url(&quot;${photo}&quot;)`, filter: wallpaper.blur ? `blur(${wallpaper.blur}px)` : undefined }" />
    <template v-if="appPack === 'glass'">
      <span class="glow g1" /><span class="glow g2" /><span class="glow g3" />
      <span class="beam b1" /><span class="beam b2" />
    </template>
    <span v-if="wallpaper.dim" class="dim" :style="{ opacity: wallpaper.dim / 100 }" />
    <span v-if="appPack !== 'glass'" class="paper" :class="{ photo: photo }" />
  </div>
</template>

<style scoped>
@layer components {
  /* 自己一層、內容不受外面影響：模糊只畫一次，捲動時不重畫。 */
  .wall { position: absolute; inset: 0; z-index: 0; overflow: hidden; contain: strict; transform: translateZ(0); background: var(--wallpaper-image), var(--pack-paper, var(--wallpaper)); background-size: cover; pointer-events: none; }
  .photo { position: absolute; inset: -40px; background: center / cover no-repeat; }
  /* 其他套組：一張素色的紙。放了自己的照片時紙變半透明，字還看得清楚。 */
  .paper { position: absolute; inset: 0; background: var(--pack-paper); }
  .paper.photo { inset: 0; opacity: var(--paper-veil, 0.86); }
  .dim { position: absolute; inset: 0; background: var(--wallpaper-dim); }
  .glow { position: absolute; border-radius: 50%; filter: blur(60px); }
  .g1 { left: -20%; top: -7%; width: 82%; aspect-ratio: 1; background: var(--wallpaper-glow-1); }
  .g2 { left: 46%; top: 31%; width: 77%; aspect-ratio: 1; background: var(--wallpaper-glow-2); }
  .g3 { left: -15%; top: 66%; width: 72%; aspect-ratio: 1; background: var(--wallpaper-glow-3); }
  .beam { position: absolute; top: -19%; background: linear-gradient(180deg, var(--wallpaper-beam), transparent 85%); }
  .b1 { left: 40%; width: 70px; height: 90%; transform: rotate(22deg); filter: blur(16px); opacity: 0.6; }
  .b2 { left: 62%; width: 34px; height: 76%; transform: rotate(26deg); filter: blur(10px); opacity: 0.45; }
}
</style>
