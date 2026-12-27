<script setup lang="ts">
// 正在播放：唱片、歌名、歌詞、進度、控制。按「一起聽」浮出兩人卡。
import { ref } from 'vue'
import { useI18n } from '@/core/i18n'
import { AppScreen, CompanionSheet, GlassButton, Icon, LoadingState, showToast } from '@/ui'
import CoverTile from '../components/CoverTile.vue'
import IconBtn from '../components/IconBtn.vue'
import LyricsPanel from '../components/LyricsPanel.vue'
import ProgressBar from '../components/ProgressBar.vue'
import PlayerControls from '../components/PlayerControls.vue'
import TogetherCard from '../components/TogetherCard.vue'
import { usePlayback } from '../composables/usePlayback'
import { usePlayerScreen } from '../composables/usePlayerScreen'
import { mmss } from '../logic/text'

const { t } = useI18n()
const pb = usePlayback()
const choosing = ref(false)
const { together, info, seconds, meet } = usePlayerScreen()
const tr = pb.track
const soon = (): void => showToast(t('music.soon'))
</script>

<template>
  <AppScreen screen="music-player" feature="music" :title="t('music.player.title')" :scroll="false">
    <template #end>
      <GlassButton variant="round" :aria-label="t('music.share')" @click="soon"><Icon name="share" :size="20" /></GlassButton>
    </template>
    <LoadingState v-if="!tr" />
    <div v-else class="col">
      <div class="stage">
        <span class="ghost-time" aria-hidden="true">{{ mmss(pb.position.value) }}</span>
        <CoverTile :cover="tr.cover" :size="216" shape="disc" class="disc" />
      </div>
      <div class="meta">
        <div class="txt">
          <div class="title">{{ tr.title }}</div>
          <div class="sub">{{ tr.artist }} · {{ t('music.inCollection', { name: pb.now.value?.collectionName ?? '' }) }}</div>
        </div>
        <IconBtn icon="heart" :filled="tr.faved" :pressed="tr.faved" :label="tr.faved ? t('music.unfav') : t('music.fav')" @click="pb.toggleFav()" />
        <IconBtn icon="chat" :label="t('music.player.comments')" @click="soon" />
        <IconBtn icon="headphones" :label="t('music.player.together')" :pressed="together" @click="together = true" />
      </div>
      <LyricsPanel class="ly" :lines="pb.lyrics.value" :current="pb.lineIndex.value" />
      <ProgressBar class="pg" :progress="pb.progress.value" :position="pb.position.value" :duration="pb.duration.value" :label="t('music.progress')" @seek="pb.seek" />
      <PlayerControls class="ctl" :playing="pb.playing.value" lead="repeat" list @toggle="pb.toggle()" @prev="pb.prev()" @next="pb.next()" @repeat="soon" @list="soon" />
    </div>
    <TogetherCard v-if="info && tr" v-model:open="together" :info="info" :title="tr.title" :seconds="seconds" @invite="choosing = true" />
    <CompanionSheet v-model:open="choosing" place="music" :title="t('music.together.invite')" :current="info?.partner?.id" @pick="meet" />
  </AppScreen>
</template>

<style scoped>
@layer features {
  .col { height: 100%; overflow-y: auto; overscroll-behavior: contain; scrollbar-width: none; display: flex; flex-direction: column; }
  .stage { position: relative; height: 216px; flex: none; display: flex; align-items: center; justify-content: center; }
  .ghost-time { position: absolute; left: -10px; top: 18px; font-size: min(120px, 28cqw); font-weight: var(--weight-thin); line-height: 1; color: var(--digits); filter: blur(4px); text-shadow: none; pointer-events: none; }
  .meta { margin-top: 12px; display: flex; align-items: center; gap: 4px; flex: none; }
  .txt { flex: 1; min-width: 0; }
  .title { font-size: 21px; font-weight: var(--weight-regular); letter-spacing: 2px; line-height: 1.3; }
  .sub { font-size: 12px; opacity: 0.78; }
  .ly { min-height: 110px; margin-top: 12px; }
  .pg { margin-top: 14px; flex: none; }
  /* 播放鍵外面還有一圈，要留位置才不會被切掉。 */
  .ctl { margin-top: 6px; padding-bottom: 7px; flex: none; }
  /* 電腦：左邊唱片和控制，右邊整塊歌詞。 */
  @container phone (min-width: 1000px) {
    .col { display: grid; grid-template: minmax(0, 1fr) repeat(3, auto) / minmax(0, 1fr) minmax(0, 1fr); column-gap: 40px; }
    .col > * { grid-column: 1; }
    .stage { height: auto; min-height: 216px; }
    .ly { grid-area: 1 / 2 / 5 / 3; margin: 0; }
  }
}
</style>
