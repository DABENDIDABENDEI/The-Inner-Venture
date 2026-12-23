<script setup lang="ts">
// 桌布：漸層＋光斑＋光束＋魚影＋格紋＋顆粒。顏色全部來自主題變數，使用者可以用 CSS 換掉。
import { computed } from 'vue'
import { resolvedTheme } from '@/core/theme'
import { appPack, wallpaper } from '../customize/store'

const photo = computed(() => (resolvedTheme.value === 'dark' ? wallpaper.night : wallpaper.day))
</script>

<template>
  <div data-part="wallpaper" class="wall" aria-hidden="true">
    <span v-if="photo" class="photo" :style="{ backgroundImage: `url(&quot;${photo}&quot;)`, filter: wallpaper.blur ? `blur(${wallpaper.blur}px)` : undefined }" />
    <span v-if="appPack !== 'glass'" class="paper" :class="{ photo: photo }" />
    <template v-else>
      <span class="glow g1" /><span class="glow g2" /><span class="glow g3" />
      <span class="beam b1" /><span class="beam b2" />
      <svg class="fish f1" viewBox="0 0 120 60"><ellipse cx="44" cy="30" rx="30" ry="13" /><path d="M70 30L112 8Q98 30 112 52Z" /><path d="M36 18Q50 2 62 19" /><path d="M40 41Q48 54 58 42" /></svg>
      <svg class="fish f2" viewBox="0 0 120 60"><ellipse cx="44" cy="30" rx="30" ry="13" /><path d="M70 30L112 8Q98 30 112 52Z" /><path d="M36 18Q50 2 62 19" /></svg>
      <span class="dot d1" /><span class="dot d2" /><span class="dot d3" />
      <svg v-if="resolvedTheme === 'dark'" class="stars" viewBox="0 0 80 280">
        <path d="M58 8l1.2 3 3 1.2-3 1.2-1.2 3-1.2-3-3-1.2 3-1.2zM50 40l1.5 3.5 3.5 1.5-3.5 1.5-1.5 3.5-1.5-3.5-3.5-1.5 3.5-1.5zM44 78l1 2.5 2.5 1-2.5 1-1 2.5-1-2.5-2.5-1 2.5-1zM42 112l1.8 4 4 1.8-4 1.8-1.8 4-1.8-4-4-1.8 4-1.8zM54 186l1.5 3.5 3.5 1.5-3.5 1.5-1.5 3.5-1.5-3.5-3.5-1.5 3.5-1.5z" />
      </svg>
      <span class="tiles" />
    </template>
    <span v-if="wallpaper.dim" class="dim" :style="{ opacity: wallpaper.dim / 100 }" />
    <span v-if="appPack === 'glass'" class="grain" />
  </div>
</template>

<style scoped>
@layer components {
  /* 自己一層、內容不受外面影響：模糊和雜訊濾鏡只畫一次，捲動時不重畫。 */
  .wall { position: absolute; inset: 0; z-index: 0; overflow: hidden; contain: strict; transform: translateZ(0); background: var(--wallpaper-image), var(--wallpaper); background-size: cover; pointer-events: none; }
  .photo { position: absolute; inset: -40px; background: center / cover no-repeat; }
  /* 其他套組：一張素色的紙，上面淡淡的點。放了自己的照片時紙變半透明，字還看得清楚。 */
  .paper { position: absolute; inset: 0; background: radial-gradient(rgb(var(--ink-rgb) / 9%) 1.2px, transparent 1.6px) 0 0 / 22px 22px, var(--pack-paper); }
  .paper.photo { inset: 0; opacity: 0.86; }
  .dim { position: absolute; inset: 0; background: var(--wallpaper-dim); }
  .glow { position: absolute; border-radius: 50%; filter: blur(60px); }
  .g1 { left: -20%; top: -7%; width: 82%; aspect-ratio: 1; background: var(--wallpaper-glow-1); }
  .g2 { left: 46%; top: 31%; width: 77%; aspect-ratio: 1; background: var(--wallpaper-glow-2); }
  .g3 { left: -15%; top: 66%; width: 72%; aspect-ratio: 1; background: var(--wallpaper-glow-3); }
  .beam { position: absolute; top: -19%; background: linear-gradient(180deg, var(--wallpaper-beam), transparent 85%); }
  .b1 { left: 40%; width: 70px; height: 90%; transform: rotate(22deg); filter: blur(16px); opacity: 0.6; }
  .b2 { left: 62%; width: 34px; height: 76%; transform: rotate(26deg); filter: blur(10px); opacity: 0.45; }
  .fish { position: absolute; fill: var(--wallpaper-fish); filter: blur(2.5px); }
  .f1 { left: 62%; top: 55%; width: 120px; }
  .f2 { left: 3%; top: 30%; width: 80px; transform: scaleX(-1) rotate(-12deg); opacity: 0.8; }
  .dot { position: absolute; border-radius: 50%; background: var(--wallpaper-ink); filter: blur(2px); }
  .d1 { left: 85%; top: 14%; width: 14px; height: 14px; opacity: 0.5; }
  .d2 { left: 10%; top: 18%; width: 8px; height: 8px; opacity: 0.6; }
  .d3 { left: 77%; top: 83%; width: 22px; height: 22px; background: var(--accent); opacity: 0.35; filter: blur(4px); }
  /* 從標題列下面開始，才不會疊在右上角的按鈕上。 */
  .stars { position: absolute; right: 2%; top: calc(var(--screen-top) + 44px); width: 80px; fill: var(--wallpaper-ink); filter: drop-shadow(0 0 4px rgb(var(--halo-rgb))); }
  .tiles {
    position: absolute; left: 0; right: 0; bottom: 0; height: 36%; opacity: 0.16;
    background-image: linear-gradient(var(--wallpaper-ink) 1px, transparent 1px), linear-gradient(90deg, var(--wallpaper-ink) 1px, transparent 1px);
    background-size: 26px 26px; mask-image: linear-gradient(180deg, transparent, #000 70%);
  }
  /* 雜訊只算一小塊再重複貼滿，不用整個螢幕都算。 */
  .grain {
    position: absolute; inset: 0; opacity: var(--wallpaper-grain-opacity);
    background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n' x='0' y='0' width='100%25' height='100%25'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3C/filter%3E%3Crect width='160' height='160' filter='url(%23n)'/%3E%3C/svg%3E");
  }
}
</style>
