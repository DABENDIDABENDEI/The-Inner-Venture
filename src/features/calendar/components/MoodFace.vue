<script setup lang="ts">
// 單獨一張心情的臉，不放日期。還沒選時是閉著的眼睛。
import { Icon } from '@/ui'
import { MOOD_FACES } from '../logic/moodFaces'
import type { Mood } from '../types'

defineProps<{ mood?: Mood }>()
</script>

<template>
  <svg v-if="mood" :key="mood" class="face" viewBox="-4 1 49 48" aria-hidden="true"><circle cx="20.5" cy="25" r="22.5" /><path :d="MOOD_FACES[mood]" /></svg>
  <Icon v-else name="eye-closed" :size="20" />
</template>

<style scoped>
@layer features {
  .face { flex: none; width: 26px; height: 26px; fill: none; stroke: currentColor; stroke-width: 2.6; stroke-linecap: round; stroke-linejoin: round; }
  /* 換心情時彈一下，平常偶爾歪一下頭。 */
  @media (prefers-reduced-motion: no-preference) {
    .face { animation: hello 0.5s cubic-bezier(0.3, 1.6, 0.5, 1) backwards, nod 7s 2s ease-in-out infinite; }
    @keyframes hello { from { scale: 0.4; opacity: 0; } }
    @keyframes nod { 0%, 84%, 100% { rotate: 0deg; } 88% { rotate: -12deg; } 94% { rotate: 10deg; } }
  }
}
</style>
