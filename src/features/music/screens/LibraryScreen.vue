<script setup lang="ts">
// 我的音樂：個人卡、收藏／歌單／最近三個分頁、底部迷你播放器。
import { ref } from 'vue'
import { useI18n } from '@/core/i18n'
import { featureRoute, useRepoQuery } from '@/core/feature'
import { AppScreen, AsyncBlock, GlassButton, Icon, showToast } from '@/ui'
import LibraryProfile from '../components/LibraryProfile.vue'
import LibraryTabs from '../components/LibraryTabs.vue'
import CollectionRow from '../components/CollectionRow.vue'
import TrackRow from '../components/TrackRow.vue'
import MiniPlayer from '../components/MiniPlayer.vue'
import { usePlayback } from '../composables/usePlayback'
import type { MusicRepo } from '../data/repo'
import type { LibTab } from '../types'

const { t } = useI18n()
const tab = ref<LibTab>('favs')
const pb = usePlayback()
const { data, loading, error, reload } = useRepoQuery('music', async (r: MusicRepo) => {
  const [profile, favs, playlists, recent] = await Promise.all([r.getProfile(), r.listCollections(), r.listPlaylists(), r.listRecent()])
  return { profile, favs, playlists, recent }
})
const soon = (): void => showToast(t('music.soon'))
</script>

<template>
  <AppScreen screen="music-library" feature="music" :title="t('music.library.title')" :scroll="false" :back-to="'/app/music/home'">
    <template #end>
      <GlassButton variant="round" :aria-label="t('music.share')" @click="soon"><Icon name="share" :size="20" /></GlassButton>
    </template>
    <AsyncBlock :loading="loading" :error="error" @retry="reload">
      <div v-if="data" class="col">
        <LibraryProfile :profile="data.profile" />
        <LibraryTabs v-model="tab" />
        <section class="panel" role="tabpanel" :aria-label="t(`music.library.tabs.${tab}`)" data-part="panel">
          <template v-if="tab !== 'recent'">
            <CollectionRow
              v-for="(c, i) in tab === 'favs' ? data.favs : data.playlists" :key="c.id" :item="c" :index="i" :active="i === 0"
              :to="featureRoute('music', 'collection', { id: c.id })" @more="soon"
            />
            <button v-if="tab === 'favs'" type="button" class="new" @click="soon"><Icon name="plus" :size="16" />{{ t('music.library.new') }}</button>
          </template>
          <template v-else>
            <TrackRow
              v-for="(tr, i) in data.recent" :key="tr.id" :track="tr" :index="i" :current="pb.track.value?.id === tr.id"
              :to="featureRoute('music', 'player')" @open="pb.playTrack(tr.id)" @fav="soon" @more="soon"
            />
          </template>
        </section>
      </div>
    </AsyncBlock>
    <template #bottom>
      <MiniPlayer class="mini" />
    </template>
  </AppScreen>
</template>

<style scoped>
@layer features {
  .col { height: 100%; display: flex; flex-direction: column; }
  .panel {
    flex: 1; min-height: 0; overflow-y: auto; scrollbar-width: none; padding: 10px 10px 92px;
    border: 1px solid var(--glass-border); border-radius: 0 26px 26px 26px; background: var(--panel-bg);
    box-shadow: 0 0 10px var(--hairline); display: flex; flex-direction: column; gap: 0;
  }
  .panel::-webkit-scrollbar { display: none; }
  .new {
    margin-top: 6px; height: 32px; flex: none; border: 1px dashed var(--ghost-border); border-radius: 16px;
    display: flex; align-items: center; justify-content: center; gap: 6px; font-size: 12.5px; color: inherit; opacity: 0.85;
  }
  .mini { position: absolute; left: 20px; right: 20px; bottom: calc(16px + var(--safe-bottom)); z-index: 3; }
  @container phone (max-height: 560px) {
    .col { overflow-y: auto; overscroll-behavior: contain; }
    .panel { overflow: visible; flex: none; }
    .mini { position: relative; inset: auto; margin-top: 4px; }
  }
}
</style>
