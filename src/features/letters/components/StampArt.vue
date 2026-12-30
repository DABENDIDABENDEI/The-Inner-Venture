<script setup lang="ts">
// 郵票：齒孔邊、小圖案；寄出去以後蓋上郵戳，上面是寄出的日期。
import { computed } from 'vue'
import type { Sticker } from '@/core/paper'
import { StickerArt } from '@/ui'

const props = defineProps<{ stamp: Sticker; at?: number }>()
const date = computed(() => { const d = new Date(props.at ?? 0); return [String(d.getFullYear()), `${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`] })
</script>

<template>
  <span class="wrap" aria-hidden="true">
    <span class="stamp"><StickerArt :name="stamp" :size="100" class="pic" /></span>
    <svg v-if="at" class="mark" viewBox="0 0 120 60">
      <circle cx="32" cy="30" r="26" /><circle cx="32" cy="30" r="20" /><path d="M60 16q8-6 16 0t16 0 16 0M60 27q8-6 16 0t16 0 16 0M60 38q8-6 16 0t16 0 16 0" />
      <text x="32" y="28">{{ date[0] }}</text><text x="32" y="40">{{ date[1] }}</text>
    </svg>
  </span>
</template>

<style scoped>
@layer features {
  .wrap { position: relative; display: block; width: 19cqw; aspect-ratio: 0.82; }
  .stamp { display: grid; place-items: center; width: 100%; height: 100%; padding: 14%; --r: 1cqw; background: radial-gradient(circle at center, transparent var(--r), var(--sheet-lined) calc(var(--r) + 0.4px)) calc(var(--r) * -1.6) calc(var(--r) * -1.6) / calc(var(--r) * 3.2) calc(var(--r) * 3.2); }
  .stamp::before { content: ''; position: absolute; inset: 1.6cqw; background: color-mix(in srgb, var(--stick-sky) 26%, var(--sheet-lined)); }
  .pic { position: relative; width: 100%; height: auto; }
  .mark { position: absolute; right: 46%; top: 30%; width: 33cqw; rotate: -9deg; overflow: visible; }
  .mark circle, .mark path { fill: none; stroke: rgb(var(--postmark-rgb) / 0.62); stroke-width: 1.6; }
  .mark text { fill: rgb(var(--postmark-rgb) / 0.8); font: 600 10px/1 var(--font-ui); text-anchor: middle; }
}
</style>
