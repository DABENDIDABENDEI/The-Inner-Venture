<script setup lang="ts">
// 主畫面的音樂小組件：歌名、第幾首、細進度線、上一首／播放／下一首、正在唱的那句歌詞。
// 2x2 只留歌名和播放鍵；4x1 是一長條：歌名、第幾首、播放鍵。還沒播過任何歌時，點了去搜尋。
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
const track = pb.track
const big = computed(() => (props.size === '4x2' || !props.size ? 54 : 44))
const sub = computed(() => {
  if (!track.value) return t('music.widget.find')
  return t('music.widget.position', { artist: track.value.artist, i: pb.queue.value.index + 1, n: pb.queue.value.tracks.length })
})
</script>

<template>
  <GlassCard class="w" :data-size="size" :data-state="track ? undefined : 'empty'" :aria-label="t('music.widget.label')" pad="18px 20px 16px">
    <RouterLink :to="featureRoute('music', track ? 'player' : 'home')" class="head">
      <div class="serif big">{{ track?.title ?? t('music.widget.empty') }}</div>
      <div class="sub">{{ sub }}</div>
    </RouterLink>
    <ProgressBar class="pg" thin inline :progress="pb.progress.value" :position="pb.position.value" :duration="pb.duration.value" :label="t('music.progress')" @seek="pb.seekTo" />
    <PlayerControls class="ctl" :playing="pb.active.value" :big="big" :spread="false" @toggle="pb.toggle()" @prev="pb.move(-1)" @next="pb.move(1)" />
    <div class="serif quote">{{ pb.line.value }}</div>
  </GlassCard>
</template>

<style scoped>
@layer features {
  .head { display: block; color: inherit; text-decoration: none; }
  .big { font-size: 26px; line-height: 1.2; overflow-wrap: anywhere; display: -webkit-box; -webkit-line-clamp: 1; -webkit-box-orient: vertical; overflow: hidden; }
  .sub { font-size: 12px; opacity: 0.8; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .pg { margin-top: 14px; }
  .ctl { margin-top: 8px; }
  .ctl :deep(.play) { box-shadow: none; }
  .quote { margin-top: 8px; text-align: center; min-height: 1.6em; font-size: 15px; line-height: 1.6; opacity: 0.8; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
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
    .quote { font-size: 13px; }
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
