<script setup lang="ts">
// 我的音樂：名字和唱片頭像、收藏／歌單／最近三個分頁、底部迷你播放器。右上角是音樂設置。
import { computed, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from '@/core/i18n'
import { featureRoute, loadRepo, useRepoQuery } from '@/core/feature'
import { AppScreen, AsyncBlock, EmptyState, FolderBox, Icon, ModalDialog, useKept, type FolderTab } from '@/ui'
import LibraryDisc from '../components/LibraryDisc.vue'
import LibraryProfile from '../components/LibraryProfile.vue'
import CollectionRow from '../components/CollectionRow.vue'
import ImportSheet from '../components/ImportSheet.vue'
import LoginCard from '../components/LoginCard.vue'
import LoginSheet from '../components/LoginSheet.vue'
import NameSheet from '../components/NameSheet.vue'
import TrackRow from '../components/TrackRow.vue'
import TrackMenuSheets from '../components/TrackMenuSheets.vue'
import MiniPlayer from '../components/MiniPlayer.vue'
import { useAccount } from '../composables/useAccount'
import { libraryChanged, touchLibrary, useFaves } from '../composables/useFaves'
import { usePlayback } from '../composables/usePlayback'
import { useTrackMenu } from '../composables/useTrackMenu'
import type { MusicRepo } from '../data/repo'
import { mmss } from '../logic/text'
import type { LibTab, ListRole } from '../types'

const { t } = useI18n()
const router = useRouter()
const tab = useKept<LibTab>('tab', 'favs')
const tabs = computed<FolderTab[]>(() => [
  { id: 'favs', icon: 'heart', label: t('music.library.tabs.favs') },
  { id: 'playlists', icon: 'archive', label: t('music.library.tabs.playlists') },
  { id: 'recent', icon: 'clock', label: t('music.library.tabs.recent') },
])
const pb = usePlayback()
const menu = useTrackMenu()
const { isFaved, toggleFave } = useFaves()
const { login, usesServer, syncing, sync, syncIfOld } = useAccount()
const { data, loading, error, reload, refresh } = useRepoQuery('music', async (r: MusicRepo) => {
  const [profile, lists, heard] = await Promise.all([r.profile(), r.lists(), r.heard()])
  return { profile, lists, heard }
})
watch(libraryChanged, refresh)
onMounted(syncIfOld)

const mine = computed(() => data.value?.lists.filter((x) => x.kind !== 'netease') ?? [])
const ROLES: ListRole[] = ['liked', 'created', 'followed', 'imported']
const groups = computed(() => ROLES.map((role) => ({ role, items: data.value?.lists.filter((x) => x.kind === 'netease' && x.role === role) ?? [] })).filter((g) => g.items.length))
const now = new Date()
const clock = mmss(now.getHours() * 60 + now.getMinutes())
const naming = ref(false)
const importing = ref(false)
const signing = ref(false)
const clearing = ref(false)
const open = (id: string) => featureRoute('music', 'collection', { id })
const repo = (): Promise<MusicRepo> => loadRepo<MusicRepo>('music')
async function create(name: string): Promise<void> {
  const { id } = await (await repo()).create(name)
  void router.push(open(id))
}
async function clearHeard(): Promise<void> {
  await (await repo()).clearHeard()
  touchLibrary()
}
</script>

<template>
  <AppScreen screen="music-library" feature="music" :title="t('music.library.title')" :scroll="false" back-to="/app/music/home">
    <template #end>
      <RouterLink :to="featureRoute('music', 'source')" class="gear" :aria-label="t('music.source.title')"><Icon name="gear" :size="20" /></RouterLink>
    </template>
    <AsyncBlock :loading="loading && !data" :error="error" @retry="reload">
      <div v-if="data" class="col">
        <LoginCard v-if="!login || !usesServer" @open="signing = true" />
        <FolderBox v-model="tab" class="folder" :items="tabs" :label="t('music.library.title')" icons>
          <template #head><LibraryProfile :profile="data.profile" :clock="clock" /></template>
          <template #corner><LibraryDisc :profile="data.profile" :spin="pb.playing.value" @switched="refresh" /></template>
          <section class="panel" role="tabpanel" :aria-label="t(`music.library.tabs.${tab}`)" data-part="panel">
            <template v-if="tab === 'favs'">
              <CollectionRow v-for="(x, i) in mine" :key="x.id" :item="x" :index="i" :active="i === 0" :to="open(x.id)" />
              <button type="button" class="new" data-act="new-list" @click="naming = true"><Icon name="plus" :size="16" />{{ t('music.library.new') }}</button>
            </template>
            <template v-else-if="tab === 'playlists'">
              <div class="acts">
                <button type="button" class="new" data-act="import" @click="importing = true"><Icon name="link" :size="16" />{{ t('music.library.import') }}</button>
                <button v-if="login && usesServer" type="button" class="new" data-act="sync" :disabled="syncing" @click="sync()"><Icon name="refresh" :size="16" />{{ t(syncing ? 'music.library.syncing' : 'music.library.sync') }}</button>
              </div>
              <EmptyState v-if="!groups.length" :text="t(syncing ? 'music.library.syncing' : 'music.library.noLists')" />
              <template v-for="g in groups" :key="g.role">
                <h2 class="role">{{ t(`music.role.${g.role}`) }}</h2>
                <CollectionRow v-for="(x, i) in g.items" :key="x.id" :item="x" :index="i" :to="open(x.id)" />
              </template>
            </template>
            <template v-else>
              <EmptyState v-if="!data.heard.length" :text="t('music.library.noHeard')" />
              <TrackRow
                v-for="(x, i) in data.heard" :key="x.id" :track="x" :index="i" :faved="isFaved(x)" :current="pb.track.value?.id === x.id" :playing="pb.playing.value"
                @open="pb.playFrom(data.heard, x.id)" @fav="toggleFave(x)" @more="menu.open(x)"
              />
              <button v-if="data.heard.length" type="button" class="new" @click="clearing = true"><Icon name="trash" :size="16" />{{ t('music.library.clearHeard') }}</button>
            </template>
          </section>
        </FolderBox>
      </div>
    </AsyncBlock>
    <template #bottom>
      <MiniPlayer class="mini" />
    </template>
    <TrackMenuSheets :actions="menu" />
    <NameSheet v-model:open="naming" :title="t('music.library.new')" @save="create" />
    <ImportSheet v-model:open="importing" />
    <LoginSheet v-model:open="signing" @done="sync(true)" />
    <ModalDialog v-model:open="clearing" :title="t('music.library.clearHeardAsk')" :confirm-text="t('music.clear')" danger @confirm="clearHeard" />
  </AppScreen>
</template>

<style scoped>
@layer features {
  .gear {
    width: var(--bar-button); height: var(--bar-button); border-radius: 50%; display: flex; align-items: center; justify-content: center;
    border: 1px solid var(--glass-border); background: var(--round-btn-bg); box-shadow: var(--soft-glow, 0 0 10px var(--hairline)); color: inherit;
  }
  .col { height: 100%; display: flex; flex-direction: column; }
  .folder { flex: 1; min-height: 0; margin-top: 4px; }
  .panel { flex: 1; min-height: 0; overflow-y: auto; padding: 16px 10px 14px; display: flex; flex-direction: column; gap: 6px; }
  .panel > [data-part="list-row"] { flex: none; }
  .acts { flex: none; display: flex; flex-wrap: wrap; gap: 8px; }
  .acts .new { flex: 1 1 130px; margin: 0; }
  .new {
    margin-top: 6px; min-height: 40px; flex: none; padding: 4px 12px; border: 1px dashed var(--ghost-border); border-radius: 20px;
    display: flex; align-items: center; justify-content: center; gap: 6px; font-size: 12.5px; color: inherit; opacity: 0.9;
  }
  .role { flex: none; margin: 8px 4px 0; font-size: 12.5px; font-weight: var(--weight-regular); letter-spacing: 1px; opacity: 0.8; }
  .mini { margin-top: var(--space-3); }
  @container phone (max-height: 680px) {
    .col { overflow-y: auto; overscroll-behavior: contain; }
    .folder { flex: none; }
  }
}
</style>
