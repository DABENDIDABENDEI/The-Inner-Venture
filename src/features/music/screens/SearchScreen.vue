<script setup lang="ts">
// 音樂首頁＝搜尋：歌手卡、單曲列表、相關搜尋。
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from '@/core/i18n'
import { featureRoute } from '@/core/feature'
import { AsyncBlock, EmptyState, Icon, showToast, useKeepScroll } from '@/ui'
import SearchBar from '../components/SearchBar.vue'
import CategoryTabs from '../components/CategoryTabs.vue'
import ArtistCard from '../components/ArtistCard.vue'
import SongRow from '../components/SongRow.vue'
import { useMusicSearch } from '../composables/useMusicSearch'
import { usePlayback } from '../composables/usePlayback'

const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const { query, cat, result, recent, loading, error, reload, toggleFav } = useMusicSearch(String(route.query.q ?? ''))
const pb = usePlayback()
const body = ref<HTMLElement>()
useKeepScroll(body)
const showArtist = computed(() => (cat.value === 'all' || cat.value === 'artists') && !!result.value?.artist)
const showSongs = computed(() => (cat.value === 'all' || cat.value === 'songs') && !!result.value?.tracks.length)
const nothing = computed(() => !!query.value.trim() && !showArtist.value && !showSongs.value)

async function play(id: string): Promise<void> {
  await pb.playTrack(id)
  void router.push(featureRoute('music', 'player'))
}
function playAll(): void {
  const first = result.value?.tracks[0]
  if (first) void play(first.id)
}
const soon = (): void => showToast(t('music.soon'))
</script>

<template>
  <div data-screen="music-search" data-feature="music" class="screen">
    <SearchBar v-model="query" :avatar="7" />
    <CategoryTabs v-model="cat" />
    <main ref="body" class="body">
      <AsyncBlock :loading="loading && !result" :error="error" @retry="reload">
        <template v-if="!query.trim()">
          <div class="h3">{{ t('music.recent') }}</div>
          <div class="chips">
            <button v-for="r in recent" :key="r" type="button" class="chip" @click="query = r">{{ r }}</button>
          </div>
        </template>
        <EmptyState v-else-if="nothing" :text="t('music.noResult')" />
        <template v-else-if="result">
          <ArtistCard v-if="showArtist && result.artist" :artist="result.artist" @play="playAll" />
          <template v-if="showSongs">
            <div class="head">
              <h2>{{ t('music.singles') }}</h2>
              <button type="button" class="all" :aria-label="t('music.playAll')" @click="playAll"><Icon name="play" :size="12" />{{ t('music.all') }}</button>
              <button type="button" class="expand" @click="soon">{{ t('music.expandAll') }}</button>
            </div>
            <SongRow
              v-for="tr in result.tracks" :key="tr.id" :track="tr" :query="query" :current="pb.track.value?.id === tr.id"
              @play="play(tr.id)" @fav="toggleFav(tr.id)" @add="soon" @more="soon"
            />
          </template>
          <div v-if="cat === 'all'" class="related">
            <span class="lbl">{{ t('music.related') }}</span>
            <button v-if="result.artist" type="button" class="chip" @click="query = result.artist.name">
              <Icon name="user" :size="14" />{{ t('music.artistChip', { name: result.artist.name }) }}
            </button>
            <button v-for="r in result.related" :key="r" type="button" class="chip" @click="soon">{{ r }}</button>
          </div>
        </template>
      </AsyncBlock>
    </main>
  </div>
</template>

<style scoped>
@layer features {
  .screen { height: 100%; display: flex; flex-direction: column; padding: calc(var(--screen-top) + 2px) 20px 0; text-shadow: var(--text-shadow); }
  .body { flex: 1; min-height: 0; margin: 4px -20px 0; padding: 0 20px calc(32px + var(--safe-bottom)); overflow-y: auto; scrollbar-width: none; }
  .body::-webkit-scrollbar { display: none; }
  @container phone (max-height: 520px) { .screen { padding-top: calc(4px + var(--safe-top)); } }
  .head { margin-top: 16px; display: flex; align-items: center; gap: 10px; }
  h2 { font-size: 20px; font-weight: var(--weight-regular); letter-spacing: 2px; }
  .all { height: 30px; padding: 0 12px 0 10px; border: 1px solid var(--ghost-border); border-radius: 15px; background: var(--round-btn-bg); display: flex; align-items: center; gap: 4px; font-size: 12px; color: inherit; }
  .all :deep(svg) { fill: currentColor; }
  .expand { margin-left: auto; font-size: 12px; opacity: 0.75; color: inherit; }
  .related { margin-top: 18px; display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
  .lbl { font-size: 12px; opacity: 0.75; }
  .h3 { margin-top: 16px; font-size: 13px; letter-spacing: 2px; opacity: 0.8; }
  .chips { margin-top: 10px; display: flex; flex-wrap: wrap; gap: 8px; }
  .chip { height: 32px; padding: 0 14px; border: 1px solid var(--ghost-border); border-radius: 16px; background: var(--ghost-bg); display: flex; align-items: center; gap: 6px; font-size: 12.5px; color: inherit; }
}
</style>
