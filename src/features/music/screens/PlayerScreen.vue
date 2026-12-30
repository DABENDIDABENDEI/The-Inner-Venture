<script setup lang="ts">
// 正在播放：唱片、歌名、歌詞、進度、控制。按「一起聽」浮出兩人卡。
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from '@/core/i18n'
import { featureRoute } from '@/core/feature'
import { AppScreen, CompanionSheet, EmptyState, GlassButton, Icon } from '@/ui'
import CoverTile from '../components/CoverTile.vue'
import IconBtn from '../components/IconBtn.vue'
import LyricsPanel from '../components/LyricsPanel.vue'
import ProgressBar from '../components/ProgressBar.vue'
import PlayerControls from '../components/PlayerControls.vue'
import QueueSheet from '../components/QueueSheet.vue'
import TogetherCard from '../components/TogetherCard.vue'
import TrackMenuSheets from '../components/TrackMenuSheets.vue'
import { useFaves } from '../composables/useFaves'
import { usePlayback } from '../composables/usePlayback'
import { usePlayerScreen } from '../composables/usePlayerScreen'
import { useTrackMenu } from '../composables/useTrackMenu'
import { readSong } from '../logic/songCard'
import { mmss } from '../logic/text'

const { t } = useI18n()
const pb = usePlayback()
const menu = useTrackMenu()
const { isFaved, toggleFave } = useFaves()
const choosing = ref(false)
const queueOpen = ref(false)
const { together, info, seconds, active, meet, end } = usePlayerScreen()
const tr = pb.track
// 從聊天裡的歌曲卡片點進來：馬上播這一首。網址換掉，返回再進來才不會又從頭播。
const { query, path } = useRoute()
const song = readSong(query)
if (song) {
  if (pb.track.value?.id !== song.id || !pb.active.value) pb.playFrom([song], song.id)
  void useRouter().replace({ path, query: query.together ? { together: query.together } : {} })
}
</script>

<template>
  <AppScreen screen="music-player" feature="music" :title="t('music.player.title')" :scroll="false">
    <template v-if="tr" #end>
      <GlassButton variant="round" :aria-label="t('music.more')" @click="menu.open(tr)"><Icon name="more" :size="20" :stroke-width="2.8" /></GlassButton>
    </template>
    <EmptyState v-if="!tr" :text="info?.partner ? t('music.player.pick', { name: info.partner.name }) : t('music.player.empty')">
      <RouterLink :to="featureRoute('music', 'home')" class="find">{{ t('music.player.find') }}</RouterLink>
    </EmptyState>
    <div v-else class="col">
      <div class="stage">
        <span class="ghost-time" aria-hidden="true">{{ mmss(pb.position.value) }}</span>
        <CoverTile :item="tr" :size="216" shape="disc" class="disc" :spin="pb.playing.value" />
      </div>
      <div class="meta">
        <div class="txt">
          <div class="title">{{ tr.title }}</div>
          <div class="sub"><span v-if="pb.trial.value" class="tag">{{ t('music.trial') }}</span>{{ [tr.artist, pb.queue.value.from ? t('music.from', { name: pb.queue.value.from.name }) : ''].filter(Boolean).join(' · ') }}</div>
        </div>
        <IconBtn icon="heart" :filled="isFaved(tr)" :pressed="isFaved(tr)" :label="isFaved(tr) ? t('music.unfav') : t('music.fav')" @click="toggleFave(tr)" />
        <IconBtn icon="list-add" :label="t('music.addTo')" @click="menu.openAdd(tr)" />
        <IconBtn icon="headphones" :label="t('music.player.together')" :pressed="together" :class="{ on: active }" @click="together = true" />
      </div>
      <LyricsPanel class="ly" :lines="pb.lyrics.value" :current="pb.lineIndex.value" :state="pb.lyricState.value" />
      <ProgressBar class="pg" :progress="pb.progress.value" :position="pb.position.value" :duration="pb.duration.value" :label="t('music.progress')" @seek="pb.seekTo" />
      <PlayerControls
        class="ctl" :playing="pb.active.value" lead="mode" :mode="pb.queue.value.mode" list
        @toggle="pb.toggle()" @prev="pb.move(-1)" @next="pb.move(1)" @mode="pb.nextMode()" @list="queueOpen = true"
      />
    </div>
    <TogetherCard v-if="info" v-model:open="together" :info="info" :title="tr?.title" :seconds="seconds" @invite="choosing = true" @end="end" />
    <CompanionSheet v-model:open="choosing" place="music" :title="t('music.together.invite')" :current="info?.partner?.id" @pick="meet" />
    <QueueSheet v-model:open="queueOpen" />
    <TrackMenuSheets :actions="menu" />
  </AppScreen>
</template>

<style scoped>
@layer features {
  .find { min-height: 44px; display: flex; align-items: center; color: var(--accent); }
  .col { height: 100%; padding-top: 2px; overflow-y: auto; overscroll-behavior: contain; scrollbar-width: none; display: flex; flex-direction: column; }
  .stage { position: relative; height: 216px; flex: none; display: flex; align-items: center; justify-content: center; }
  .ghost-time { position: absolute; left: -10px; top: 18px; font-size: min(120px, 28cqw); font-weight: var(--weight-thin); line-height: 1; color: var(--digits); filter: blur(4px); text-shadow: none; pointer-events: none; }
  .meta { margin-top: 12px; display: flex; align-items: center; gap: 4px; flex: none; }
  .txt { flex: 1; min-width: 0; }
  .title { font-size: 21px; font-weight: var(--weight-regular); letter-spacing: 2px; line-height: 1.3; overflow-wrap: anywhere; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
  .sub { font-size: 12px; opacity: 0.78; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .tag { margin-inline-end: 6px; padding: 0 5px; border: 1px solid rgb(var(--rose-soft-rgb) / 0.6); border-radius: 5px; font-size: 10px; color: var(--accent); }
  .on { color: var(--accent); }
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
