<script setup lang="ts">
// 日記本的封面：布面、燙金的名字、貼紙和一條束帶。size 是寬度（cqw 或 px 由外面決定）。
import { StickerArt, useHand } from '@/ui'
import type { DiaryBook } from '../types'

const props = withDefaults(defineProps<{ book: DiaryBook; name: string; stickerSize?: number }>(), { stickerSize: 40 })
const ink = useHand(() => [['neat', props.book.title + props.name]])
</script>

<template>
  <span class="cover" :data-cover="book.cover">
    <span class="label" :data-ink="ink"><b>{{ book.title || name }}</b><small v-if="book.title">{{ name }}</small></span>
    <StickerArt v-if="book.sticker" class="stick" :name="book.sticker" :size="stickerSize" />
    <i class="band" aria-hidden="true" />
  </span>
</template>

<style scoped>
@layer features {
  .cover {
    position: relative; display: block; width: 100%; aspect-ratio: 0.72; container-type: inline-size; overflow: hidden; border-radius: 5px 11px 11px 5px; color: var(--book-foil); text-shadow: none;
    background:
      linear-gradient(90deg, rgb(var(--sheet-shade-rgb) / 0.45) 0, transparent 3.5%, rgb(var(--book-gloss-rgb) / 0.14) 5%, rgb(var(--sheet-shade-rgb) / 0.28) 7%, transparent 11%),
      repeating-linear-gradient(0deg, rgb(var(--book-gloss-rgb) / 0.045) 0 1px, transparent 1px 3px), repeating-linear-gradient(90deg, rgb(var(--sheet-shade-rgb) / 0.07) 0 1px, transparent 1px 3px), var(--c);
    box-shadow: inset -1px -1px 0 rgb(var(--sheet-shade-rgb) / 0.35), 4px 0 0 -1px var(--sheet-plain), 5px 1px 0 -1px rgb(var(--sheet-shade-rgb) / 0.3), 0 16px 26px -12px rgb(var(--sheet-shade-rgb) / 0.75);
  }
  [data-cover='navy'] { --c: var(--book-navy); } [data-cover='wine'] { --c: var(--book-wine); } [data-cover='forest'] { --c: var(--book-forest); }
  [data-cover='camel'] { --c: var(--book-camel); } [data-cover='rose'] { --c: var(--book-rose); } [data-cover='slate'] { --c: var(--book-slate); }
  .label { position: absolute; inset: 17% 22% auto 18%; display: grid; gap: 0.35em; font-family: var(--hand-neat); font-size: 10.5cqw; line-height: 1.35; overflow-wrap: anywhere; }
  .label b { font-weight: 400; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
  .label small { font-size: 0.62em; opacity: 0.8; }
  .stick { position: absolute; left: 17%; bottom: 12%; rotate: -9deg; }
  .band { position: absolute; inset: 0 11% 0 auto; width: 3.5%; background: rgb(var(--sheet-shade-rgb) / 0.55); box-shadow: 1px 0 0 rgb(var(--book-gloss-rgb) / 0.12); }
}
</style>
