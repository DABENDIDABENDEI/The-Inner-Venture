<script setup lang="ts">
// 我的音樂上方的自己：名字、收藏和一起聽的統計，背景是模糊的現在幾點。唱片頭像在資料夾右上角（LibraryDisc）。
import { useI18n } from '@/core/i18n'
import { BlurDigits } from '@/ui'
import type { MusicProfile } from '../types'

defineProps<{ profile: MusicProfile; clock: string }>()
const { t } = useI18n()
</script>

<template>
  <div class="who" role="group" :aria-label="t('music.library.profile')">
    <BlurDigits class="clock" :text="clock" />
    <span class="name">{{ profile.name }}</span>
    <span class="meta">{{ t('music.library.stats', { fav: profile.favCount, minutes: profile.togetherMinutes }) }}</span>
  </div>
</template>

<style scoped>
@layer features {
  .who { position: relative; z-index: 0; min-width: 0; padding: 8px 2px 14px; display: flex; flex-direction: column; gap: 2px; }
  .clock { left: -4px; top: -8px; }
  .name { font-size: 21px; font-weight: 600; line-height: 1.35; letter-spacing: 0.5px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .meta { font-size: 12px; line-height: 1.5; color: var(--text-soft); }
}
</style>
