<script setup lang="ts">
// 主畫面的音樂小組件：歌單名、第幾首、細進度線、上一首／播放／下一首、一句英文。
import { useI18n } from '@/core/i18n'
import { featureRoute } from '@/core/feature'
import { GlassCard } from '@/ui'
import ProgressBar from '../components/ProgressBar.vue'
import PlayerControls from '../components/PlayerControls.vue'
import { usePlayback } from '../composables/usePlayback'

const { t } = useI18n()
const pb = usePlayback()
const now = pb.now
</script>

<template>
  <GlassCard class="w" :aria-label="t('music.widget.label')" pad="18px 20px 16px">
    <RouterLink :to="featureRoute('music', 'player')" class="head">
      <div class="serif big">{{ now?.playlistTitle }}</div>
      <div v-if="now" class="sub">{{ t('music.widget.position', { name: now.playlistName, i: pb.queueIndex.value + 1, n: now.queue.length }) }}</div>
    </RouterLink>
    <ProgressBar class="pg" thin inline :progress="pb.progress.value" :position="pb.position.value" :duration="pb.duration.value" :label="t('music.progress')" @seek="pb.seek" />
    <PlayerControls class="ctl" :playing="pb.playing.value" :big="54" :spread="false" @toggle="pb.toggle()" @prev="pb.prev()" @next="pb.next()" />
    <div v-if="now" class="serif quote">{{ now.quote }}</div>
  </GlassCard>
</template>

<style scoped>
@layer features {
  .head { display: block; color: inherit; text-decoration: none; }
  .big { font-size: 26px; line-height: 1.2; }
  .sub { font-size: 12px; opacity: 0.8; }
  .pg { margin-top: 14px; }
  .ctl { margin-top: 8px; }
  .ctl :deep(.play) { box-shadow: 0 0 18px rgba(190, 205, 255, 0.45); }
  .quote { margin-top: 8px; text-align: center; font-size: 15px; line-height: 1.6; opacity: 0.8; white-space: pre-line; }
  @container desktop-pages (max-height: 610px) {
    .pg, .ctl, .quote { margin-top: 3px; }
    .quote { line-height: 1.35; }
  }
  @container desktop-pages (max-height: 490px) {
    .big { font-size: 21px; }
    .quote { white-space: normal; font-size: 13px; }
  }
}
</style>
