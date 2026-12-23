<script setup lang="ts">
// 主畫面的音樂小組件：歌單名、第幾首、細進度線、上一首／播放／下一首、一句英文。
// 2x2 只留歌單名和播放鍵；4x1 是一長條：歌單名、第幾首、播放鍵。
import { computed } from 'vue'
import { useI18n } from '@/core/i18n'
import { featureRoute, type WidgetSize } from '@/core/feature'
import { GlassCard } from '@/ui'
import ProgressBar from '../components/ProgressBar.vue'
import PlayerControls from '../components/PlayerControls.vue'
import { usePlayback } from '../composables/usePlayback'

const props = defineProps<{ size?: WidgetSize }>()
const { t } = useI18n()
const pb = usePlayback()
const now = pb.now
const big = computed(() => (props.size === '4x2' || !props.size ? 54 : 44))
</script>

<template>
  <GlassCard class="w" :data-size="size" :aria-label="t('music.widget.label')" pad="18px 20px 16px">
    <RouterLink :to="featureRoute('music', 'player')" class="head">
      <div class="serif big">{{ now?.playlistTitle }}</div>
      <div v-if="now" class="sub">{{ t('music.widget.position', { name: now.playlistName, i: pb.queueIndex.value + 1, n: now.queue.length }) }}</div>
    </RouterLink>
    <ProgressBar class="pg" thin inline :progress="pb.progress.value" :position="pb.position.value" :duration="pb.duration.value" :label="t('music.progress')" @seek="pb.seek" />
    <PlayerControls class="ctl" :playing="pb.playing.value" :big="big" :spread="false" @toggle="pb.toggle()" @prev="pb.prev()" @next="pb.next()" />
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
  .ctl :deep(.play) { box-shadow: none; }
  .quote { margin-top: 8px; text-align: center; font-size: 15px; line-height: 1.6; opacity: 0.8; white-space: pre-line; }
  .w[data-size='2x2'] { height: var(--square-height, 168px); display: flex; flex-direction: column; }
  .w[data-size='2x2'] .big { font-size: 20px; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
  .w[data-size='2x2'] .ctl { margin-top: auto; gap: 14px; }
  .w[data-size='2x2'] .pg, .w[data-size='2x2'] .quote, .w[data-size='2x2'] .sub { display: none; }
  .w[data-size='4x1'] { display: flex; align-items: center; gap: 10px; }
  .w[data-size='4x1'] .head { flex: 1; min-width: 0; }
  .w[data-size='4x1'] .big { font-size: 18px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .w[data-size='4x1'] .sub { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .w[data-size='4x1'] .ctl { margin-top: 0; flex: none; }
  .w[data-size='4x1'] .pg, .w[data-size='4x1'] .quote { display: none; }
  @container desktop-pages (max-height: 610px) {
    .pg, .ctl, .quote { margin-top: 3px; }
    .quote { line-height: 1.35; }
  }
  @container desktop-pages (max-height: 490px) {
    .big { font-size: 21px; }
    .quote { white-space: normal; font-size: 13px; }
  }
  /* 電腦側邊欄：只留歌名、進度和按鈕。 */
  @container side-column (max-width: 300px) {
    .big { font-size: 21px; line-height: 1.4; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .pg { margin-top: 8px; }
    .ctl { gap: 26px; }
    .quote { display: none; }
  }
}
</style>
