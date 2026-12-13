<script setup lang="ts">
// 歌詞面板：目前那行最大最亮，離越遠越小越淡，上下邊緣淡出。
import { computed } from 'vue'
import { useI18n } from '@/core/i18n'
import type { LyricLine } from '../types'
import { lyricWindow } from '../logic/text'
const props = defineProps<{ lines: LyricLine[]; current: number }>()
const { t } = useI18n()
const rows = computed(() => lyricWindow(props.lines, props.current, 3))
const SIZE = [20, 15, 14, 13]
const OP = [1, 0.7, 0.5, 0.35]
</script>

<template>
  <section class="ly" :aria-label="t('music.lyrics')" data-part="lyrics">
    <p
      v-for="r in rows" :key="r.line.at" :class="{ cur: r.dist === 0 }" :aria-current="r.dist === 0 ? 'true' : undefined"
      :style="{ fontSize: `${SIZE[r.dist]}px`, opacity: OP[r.dist] }"
    >
      {{ r.line.text }}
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
  p { line-height: 1.55; transition: font-size 0.3s ease, opacity 0.3s ease; }
  .cur { font-weight: var(--weight-regular); color: #FFFFFF; letter-spacing: 2px; text-shadow: 0 0 14px rgba(190, 205, 255, 0.8), 0 0 28px rgba(255, 198, 221, 0.4); }
}
</style>
