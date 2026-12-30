<script setup lang="ts">
// 一個列表：收藏的歌、收藏夾、本機音樂、網易雲的歌單／專輯／歌手。大封面、播放全部、歌。
import { computed, ref, useTemplateRef } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from '@/core/i18n'
import { featureRoute } from '@/core/feature'
import { AppScreen, BottomSheet, EmptyState, GlassButton, Icon, LoadingState, ModalDialog, useBack } from '@/ui'
import ActionRow from '../components/ActionRow.vue'
import CollectionHero from '../components/CollectionHero.vue'
import LoadError from '../components/LoadError.vue'
import NameSheet from '../components/NameSheet.vue'
import TrackMenuSheets from '../components/TrackMenuSheets.vue'
import TrackRow from '../components/TrackRow.vue'
import { useCollection } from '../composables/useCollection'
import { useFaves } from '../composables/useFaves'
import { useMore } from '../composables/useMore'
import { usePlayback } from '../composables/usePlayback'
import { useTrackMenu } from '../composables/useTrackMenu'

const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const back = useBack(() => '/app/music/library')
const pb = usePlayback()
const menu = useTrackMenu()
const { isFaved, toggleFave } = useFaves()
const id = computed(() => String(route.query.id ?? 'faved'))
const { data, error, updating, load, update, keep, rename, remove, link, seconds, copyLink, adding, addFiles } = useCollection(id, () => { void back() })
const list = computed(() => data.value?.list)
const tracks = computed(() => data.value?.tracks ?? [])
const { shown, hasMore } = useMore(() => tracks.value, useTemplateRef<HTMLElement>('end'))
const settings = ref(false)
const naming = ref(false)
const removing = ref(false)
const input = ref<HTMLInputElement>()
const own = computed(() => list.value?.kind === 'mine')
const online = computed(() => list.value?.kind === 'netease')
/** 帳號裡的歌單跟著網易雲，不在這裡刪；登出時會一起拿掉。 */
const removable = computed(() => own.value || (online.value && data.value?.saved && list.value?.role === 'imported'))
const hasSettings = computed(() => own.value || online.value)

const from = computed(() => list.value && { id: list.value.id, name: list.value.name })
function play(trackId: string): void { pb.playFrom(tracks.value, trackId, from.value) }
function playAll(): void {
  play(tracks.value[0].id)
  void router.push(featureRoute('music', 'player'))
}
function shuffle(): void {
  while (pb.queue.value.mode !== 'shuffle') pb.nextMode()
  play(tracks.value[Math.floor(Math.random() * tracks.value.length)].id)
  void router.push(featureRoute('music', 'player'))
}
function onFiles(e: Event): void {
  const el = e.target as HTMLInputElement
  void addFiles([...el.files ?? []])
  el.value = ''
}
const run = (what: () => unknown) => (): void => {
  settings.value = false
  what()
}
</script>

<template>
  <AppScreen screen="music-collection" feature="music" :title="list?.name ?? t('music.collection.title')" back-to="/app/music/library">
    <template v-if="hasSettings" #end>
      <GlassButton variant="round" :aria-label="t('music.collection.settings')" @click="settings = true"><Icon name="more" :size="20" :stroke-width="2.8" /></GlassButton>
    </template>
    <LoadError v-if="error" :error="error" @retry="load()" />
    <LoadingState v-else-if="!data" />
    <template v-else-if="list">
      <CollectionHero :item="list" :count="tracks.length" :seconds="seconds" />
      <div class="btns">
        <template v-if="tracks.length">
          <button type="button" class="pill" @click="playAll"><Icon name="play" :size="14" />{{ t('music.playAll') }}</button>
          <button type="button" class="ghost" @click="shuffle"><Icon name="shuffle" :size="16" />{{ t('music.shuffle') }}</button>
        </template>
        <button v-if="list.kind === 'files'" type="button" class="ghost" data-act="add-files" :disabled="!!adding" @click="input?.click()"><Icon name="plus" :size="16" />{{ adding ? t('music.collection.adding', adding) : t('music.collection.addFiles') }}</button>
        <button v-else-if="!data.saved" type="button" class="ghost" data-act="keep" @click="keep"><Icon name="list-add" :size="16" />{{ t('music.collection.keep') }}</button>
        <input ref="input" type="file" accept="audio/*,.mp3,.m4a,.flac,.wav,.ogg" multiple class="file" :aria-label="t('music.collection.addFiles')" @change="onFiles">
      </div>
      <EmptyState v-if="!tracks.length" :text="t('music.collection.empty')" />
      <template v-else>
        <div class="lh"><span>{{ t('music.collection.songs', { n: tracks.length }) }}</span><span v-if="updating">{{ t('music.library.syncing') }}</span></div>
        <TrackRow
          v-for="(tr, i) in shown" :key="tr.id" :track="tr" :index="i" :faved="isFaved(tr)" :current="pb.track.value?.id === tr.id" :playing="pb.playing.value"
          @open="play(tr.id)" @fav="toggleFave(tr)" @more="menu.open(tr, list.id)"
        />
        <div v-if="hasMore" ref="end" class="end" aria-hidden="true" />
      </template>
    </template>
    <BottomSheet v-model:open="settings" :title="t('music.collection.settings')">
      <div class="menu">
        <ActionRow v-if="online && data?.saved" icon="refresh" :label="t('music.collection.update')" data-act="update" @click="run(update)()" />
        <ActionRow v-if="link" icon="link" :label="t('music.collection.copyLink')" @click="run(copyLink)()" />
        <ActionRow v-if="own" icon="edit" :label="t('music.collection.rename')" data-act="rename" @click="run(() => { naming = true })()" />
        <ActionRow v-if="removable" icon="trash" danger :label="t('music.collection.remove')" data-act="remove" @click="run(() => { removing = true })()" />
      </div>
    </BottomSheet>
    <NameSheet v-model:open="naming" :title="t('music.collection.rename')" :value="list?.name" @save="rename" />
    <ModalDialog
      v-model:open="removing" danger :title="t('music.collection.removeAsk', { name: list?.name })" :message="t(own ? 'music.collection.removeMine' : 'music.collection.removeNetease')"
      :confirm-text="t('music.collection.remove')" @confirm="remove"
    />
    <TrackMenuSheets :actions="menu" />
  </AppScreen>
</template>

<style scoped>
@layer features {
  .btns { margin-top: 16px; display: flex; flex-wrap: wrap; gap: 10px; }
  .pill, .ghost { flex: 1 1 130px; min-height: 44px; padding: 4px 12px; border-radius: 22px; display: flex; align-items: center; justify-content: center; gap: 8px; font-size: 14px; color: inherit; }
  .pill { background: var(--pill-bg); color: var(--pill-text); text-shadow: none; box-shadow: var(--pill-glow); font-weight: var(--weight-regular); }
  .pill :deep(svg) { fill: currentColor; }
  .ghost { border: 1px solid var(--ghost-border); background: var(--ghost-bg); }
  .lh { margin: 18px 0 4px; display: flex; justify-content: space-between; font-size: 11.5px; opacity: 0.75; }
  .file { display: none; }
  .end { height: 1px; }
  .menu { display: flex; flex-direction: column; padding-bottom: 8px; }
}
</style>
