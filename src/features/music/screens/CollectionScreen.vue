<script setup lang="ts">
// 收藏夾：大封面、播放全部／隨機播放、收藏的歌。
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from '@/core/i18n'
import { featureRoute, useRepoQuery } from '@/core/feature'
import { AppScreen, AsyncBlock, GlassButton, Icon, showToast } from '@/ui'
import CollectionHero from '../components/CollectionHero.vue'
import TrackRow from '../components/TrackRow.vue'
import { usePlayback } from '../composables/usePlayback'
import type { MusicRepo } from '../data/repo'

const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const pb = usePlayback()
const id = computed(() => String(route.query.id ?? 'c1'))
const { data, loading, error, reload } = useRepoQuery('music', (r: MusicRepo) => r.getCollection(id.value))
const player = featureRoute('music', 'player')

async function shuffle(): Promise<void> {
  const list = data.value?.tracks ?? []
  if (!list.length) return
  await pb.playTrack(list[Math.floor(Math.random() * list.length)].id)
  void router.push(player)
}
async function playFirst(): Promise<void> {
  const first = data.value?.tracks[0]
  if (first) await pb.playTrack(first.id)
}
const soon = (): void => showToast(t('music.soon'))
</script>

<template>
  <AppScreen screen="music-collection" feature="music" :title="t('music.collection.title')" back-to="/app/music/library">
    <template #end>
      <GlassButton variant="round" :aria-label="t('music.collection.settings')" @click="soon"><Icon name="more" :size="20" :stroke-width="2.8" /></GlassButton>
    </template>
    <AsyncBlock :loading="loading" :error="error" @retry="reload">
      <template v-if="data">
        <CollectionHero :item="data.collection" />
        <div class="btns">
          <RouterLink :to="player" class="pill" @click="playFirst"><Icon name="play" :size="14" />{{ t('music.playAll') }}</RouterLink>
          <button type="button" class="ghost" @click="shuffle"><Icon name="shuffle" :size="16" />{{ t('music.shuffle') }}</button>
        </div>
        <div class="lh"><span>{{ t('music.collection.songs', { n: data.tracks.length }) }}</span><span>{{ t('music.collection.order') }}</span></div>
        <TrackRow
          v-for="(tr, i) in data.tracks" :key="tr.id" :track="tr" :index="i" :to="player"
          :current="pb.track.value?.id === tr.id" :playing="pb.playing.value" @open="pb.playTrack(tr.id)" @fav="soon" @more="soon"
        />
      </template>
    </AsyncBlock>
  </AppScreen>
</template>

<style scoped>
@layer features {
  .btns { margin-top: 16px; display: flex; gap: 10px; }
  .pill, .ghost { flex: 1; height: 44px; border-radius: 22px; display: flex; align-items: center; justify-content: center; gap: 8px; font-size: 14px; color: inherit; text-decoration: none; }
  .pill { background: var(--pill-bg); color: var(--pill-text); text-shadow: none; box-shadow: var(--pill-glow); font-weight: var(--weight-regular); }
  .pill :deep(svg) { fill: currentColor; }
  .ghost { border: 1px solid var(--ghost-border); background: var(--ghost-bg); }
  .lh { margin: 18px 0 4px; display: flex; justify-content: space-between; font-size: 11.5px; opacity: 0.75; }
}
</style>
