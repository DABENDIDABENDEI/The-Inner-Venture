<script setup lang="ts">
// 音樂首頁＝搜尋：歌手卡、歌曲、歌單、專輯、相關搜尋。還沒輸入時是最近搜尋和排行榜。
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from '@/core/i18n'
import { featureRoute, useRepoQuery } from '@/core/feature'
import { AsyncBlock, EmptyState, Icon, useKeepScroll } from '@/ui'
import SearchBar from '../components/SearchBar.vue'
import CategoryTabs from '../components/CategoryTabs.vue'
import ArtistCard from '../components/ArtistCard.vue'
import SongRow from '../components/SongRow.vue'
import CollectionRow from '../components/CollectionRow.vue'
import LoadError from '../components/LoadError.vue'
import LoginCard from '../components/LoginCard.vue'
import LoginSheet from '../components/LoginSheet.vue'
import MiniPlayer from '../components/MiniPlayer.vue'
import TrackMenuSheets from '../components/TrackMenuSheets.vue'
import { useAccount } from '../composables/useAccount'
import { useMyFace } from '../composables/useMyFace'
import { useFaves } from '../composables/useFaves'
import { useMusicSearch } from '../composables/useMusicSearch'
import { usePlayback } from '../composables/usePlayback'
import { useTrackMenu } from '../composables/useTrackMenu'
import type { MusicRepo } from '../data/repo'
import { CHARTS, relatedArtists } from '../logic/charts'
import type { Track } from '../types'

const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const { query, cat, cats, result, recent, loading, error, run, remember, forget } = useMusicSearch(String(route.query.q ?? ''))
const pb = usePlayback()
const menu = useTrackMenu()
const { isFaved, toggleFave } = useFaves()
const { data: profile } = useRepoQuery('music', (r: MusicRepo) => r.profile())
const face = useMyFace(() => profile.value)
const { login, usesServer, sync } = useAccount()
const signing = ref(false)
const body = ref<HTMLElement>()
useKeepScroll(body)

const tracks = computed(() => result.value?.tracks ?? [])
const shown = computed(() => (cat.value === 'together' ? result.value?.together ?? [] : tracks.value))
const lists = computed(() => (['playlists', 'albums', 'artists'] as const).map((id) => ({ id, items: id === 'artists' && cat.value === 'all' ? [] : result.value?.[id] ?? [] })).filter((x) => x.items.length))
const artists = computed(() => relatedArtists(tracks.value, query.value))
const star = computed(() => (cat.value === 'all' ? result.value?.artists[0] ?? artists.value.exact : undefined))
const nothing = computed(() => !shown.value.length && !lists.value.length && !star.value)
const favedOf = (name: string): number => tracks.value.filter((x) => x.artist.includes(name) && isFaved(x)).length
const open = (id: string) => featureRoute('music', 'collection', { id })

async function play(list: Track[], id: string): Promise<void> {
  remember()
  pb.playFrom(list, id)
  await router.push(featureRoute('music', 'player'))
}
const playAll = (list: Track[]): void => { if (list.length) void play(list, list[0].id) }
</script>

<template>
  <div data-screen="music-search" data-feature="music" class="screen">
    <SearchBar v-model="query" :avatar="face" @enter="run().then(remember)" />
    <CategoryTabs v-if="query.trim()" v-model="cat" :cats="cats" />
    <main ref="body" class="body">
      <template v-if="!query.trim()">
        <template v-if="recent.length">
          <div class="h3"><span>{{ t('music.recent') }}</span><button type="button" class="clear" @click="forget">{{ t('music.clear') }}</button></div>
          <div class="chips"><button v-for="r in recent" :key="r" type="button" class="chip" @click="query = r">{{ r }}</button></div>
        </template>
        <div class="h3">{{ t('music.charts') }}</div>
        <div class="charts"><RouterLink v-for="c in CHARTS" :key="c.id" class="chart" :data-chart="c.name" :to="open(c.id)"><Icon name="music" :size="18" />{{ t(`music.chart.${c.name}`) }}</RouterLink></div>
        <LoginCard v-if="!login || !usesServer" @open="signing = true" />
      </template>
      <LoadError v-else-if="error" :error="error" @retry="run" />
      <AsyncBlock v-else :loading="loading && !result">
        <EmptyState v-if="result && nothing" :text="t(cat === 'together' ? 'music.noTogether' : 'music.noResult')" />
        <template v-else-if="result">
          <ArtistCard v-if="star" :artist="star" :faved="favedOf(star.name)" :to="star.ref ? open(star.id) : undefined" @play="playAll(tracks)" />
          <template v-if="shown.length">
            <div class="head">
              <h2>{{ t('music.singles') }}</h2>
              <button type="button" class="all" :aria-label="t('music.playAll')" @click="playAll(shown)"><Icon name="play" :size="12" />{{ t('music.all') }}</button>
            </div>
            <SongRow
              v-for="tr in shown" :key="tr.id" :track="tr" :query="query" :faved="isFaved(tr)" :current="pb.track.value?.id === tr.id"
              @play="play(shown, tr.id)" @fav="toggleFave(tr)" @add="menu.openAdd(tr)" @more="menu.open(tr)"
            />
          </template>
          <template v-for="g in lists" :key="g.id">
            <div class="head"><h2>{{ t(`music.cats.${g.id}`) }}</h2></div>
            <CollectionRow v-for="(x, i) in g.items" :key="x.id" :item="x" :index="i" :to="open(x.id)" @click="remember" />
          </template>
          <div v-if="cat === 'all' && artists.others.length" class="related">
            <span class="lbl">{{ t('music.related') }}</span>
            <button v-for="name in artists.others" :key="name" type="button" class="chip" @click="query = name"><Icon name="user" :size="14" />{{ t('music.artistChip', { name }) }}</button>
          </div>
        </template>
      </AsyncBlock>
    </main>
    <MiniPlayer class="mini" />
    <TrackMenuSheets :actions="menu" />
    <LoginSheet v-model:open="signing" @done="sync(true)" />
  </div>
</template>

<style scoped>
@layer features {
  .screen { height: 100%; display: flex; flex-direction: column; padding: calc(var(--screen-top) + 2px) 20px var(--safe-bottom); text-shadow: var(--text-shadow); }
  .body { flex: 1; min-height: 0; margin: 4px -20px 0; padding: 0 20px 24px; overflow-y: auto; scrollbar-width: none; }
  .body::-webkit-scrollbar { display: none; }
  .mini { flex: none; margin-bottom: 12px; }
  @container phone (max-height: 520px) { .screen { padding-top: calc(4px + var(--safe-top)); } }
  .head { margin-top: 16px; display: flex; align-items: center; gap: 10px; }
  h2 { font-size: 20px; font-weight: var(--weight-regular); letter-spacing: 2px; }
  .all { height: 30px; padding: 0 12px 0 10px; border: 1px solid var(--ghost-border); border-radius: 15px; background: var(--round-btn-bg); display: flex; align-items: center; gap: 4px; font-size: 12px; color: inherit; }
  .all :deep(svg) { fill: currentColor; }
  .related { margin-top: 18px; display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
  .lbl { font-size: 12px; opacity: 0.75; }
  .h3 { margin-top: 12px; min-height: 36px; display: flex; align-items: center; justify-content: space-between; font-size: 13px; letter-spacing: 2px; opacity: 0.85; }
  .clear { min-height: 36px; padding: 0 4px; font-size: 12px; color: inherit; opacity: 0.8; }
  .chips { margin-top: 4px; display: flex; flex-wrap: wrap; gap: 8px; }
  .chip { max-width: 100%; min-height: 32px; padding: 6px 14px; border: 1px solid var(--ghost-border); border-radius: 16px; background: var(--ghost-bg); display: flex; align-items: center; gap: 6px; font-size: 12.5px; text-align: start; color: inherit; }
  .charts { margin-top: 4px; display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
  .chart { height: 60px; padding: 0 16px; border: 1px solid var(--glass-border); border-radius: 18px; background: var(--panel-bg); display: flex; align-items: center; gap: 10px; font-size: 14px; color: inherit; text-decoration: none; }
}
</style>
