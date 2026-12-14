<script setup lang="ts">
// 我的音樂上方的個人卡：背景大大的模糊時間、一句英文、唱片頭像。
import { useI18n } from '@/core/i18n'
import { GlassCard } from '@/ui'
import CoverTile from './CoverTile.vue'
import type { MusicProfile } from '../types'
defineProps<{ profile: MusicProfile }>()
const { t } = useI18n()
</script>

<template>
  <GlassCard class="pf" pad="12px 14px" :aria-label="t('music.library.profile')">
    <span class="clock" aria-hidden="true">{{ profile.clock }}</span>
    <span class="serif motto" aria-hidden="true">{{ profile.motto }}</span>
    <CoverTile :cover="profile.cover" :size="64" shape="disc" class="disc" />
    <div class="who">
      <span class="name">{{ profile.name }}</span>
      <span class="meta">{{ t('music.library.stats', { fav: profile.favCount, minutes: profile.togetherMinutes }) }}</span>
    </div>
  </GlassCard>
</template>

<style scoped>
@layer features {
  .pf { position: relative; overflow: hidden; height: 92px; flex: none; display: flex; align-items: flex-end; }
  .clock {
    position: absolute; left: -4px; top: -14px; font-size: 72px; font-weight: var(--weight-thin); line-height: 1; letter-spacing: -2px;
    color: rgba(200, 215, 255, 0.32); filter: blur(3px); transform: skewX(-6deg); text-shadow: none; pointer-events: none;
  }
  .motto { position: absolute; left: 16px; top: 12px; font-size: 13px; letter-spacing: 2px; color: var(--text-faint); }
  .disc { position: absolute; right: 14px; top: 14px; }
  .who { position: relative; display: flex; flex-direction: column; gap: 2px; }
  .name { font-size: 17px; font-weight: var(--weight-regular); letter-spacing: 1px; }
  .meta { font-size: 11px; opacity: 0.8; }
}
</style>
