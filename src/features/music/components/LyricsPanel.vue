<script setup lang="ts">
// 歌詞面板：目前那行最大最亮，離越遠越小越淡，上下邊緣淡出。
import { computed } from 'vue'
import { useI18n } from '@/core/i18n'
import type { LyricLine } from '../types'
import { lyricWindow } from '../logic/text'
const props = defineProps<{ lines: LyricLine[]; current: number; state: 'loading' | 'ready' | 'none' }>()
const { t } = useI18n()
const rows = computed(() => lyricWindow(props.lines, props.current, 3))
const SIZE = [20, 15, 14, 13]
const OP = [1, 0.7, 0.5, 0.35]
</script>

<template>
  <section class="ly" :aria-label="t('music.lyrics')" data-part="lyrics">
    <p v-if="!lines.length" class="none">{{ t(state === 'loading' ? 'music.loadingLyrics' : 'music.noLyrics') }}</p>
    <p
      v-for="r in rows" :key="r.i" :class="{ cur: r.dist === 0 }" :aria-current="r.dist === 0 ? 'true' : undefined"
      :style="{ fontSize: `${SIZE[r.dist]}px`, opacity: OP[r.dist] }"
    >
      {{ r.line.text }}<small v-if="r.line.sub">{{ r.line.sub }}</small>
    </p>
  </section>
</template>

<style scoped>
@layer features {
  .ly {
    flex: 1; min-height: 0; padding: 16px 18px; border-radius: 26px; overflow: hidden;
    border: 1px solid var(--glass-border); background: var(--glass-bg); box-shadow: var(--glass-shadow);
    backdrop-filter: var(--glass-blur); -webkit-backdrop-filter: var(--glass-blur);
    display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center;
    -webkit-mask-image: linear-gradient(180deg, transparent 0, #000 18%, #000 82%, transparent 100%);
    mask-image: linear-gradient(180deg, transparent 0, #000 18%, #000 82%, transparent 100%);
  }
  p { line-height: 1.55; }
  small { display: block; font-size: 0.72em; opacity: 0.8; letter-spacing: 0; }
  .none { font-size: 14px; opacity: 0.75; }
  .cur { font-weight: var(--weight-regular); color: var(--text); letter-spacing: 2px; text-shadow: var(--text-glow-soft); }
}
</style>
