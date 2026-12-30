<script setup lang="ts">
// 一首歌的「更多」抽屜，和它會打開的：選收藏夾、新建收藏夾、確認刪除檔案。
import { computed } from 'vue'
import { useI18n } from '@/core/i18n'
import { BottomSheet, ModalDialog } from '@/ui'
import type { TrackMenu } from '../composables/useTrackMenu'
import { FAVED, fileOf } from '../data/tables'
import { songLink } from '../logic/links'
import ActionRow from './ActionRow.vue'
import CoverTile from './CoverTile.vue'
import NameSheet from './NameSheet.vue'

const props = defineProps<{ actions: TrackMenu }>()
const { t } = useI18n()
const { track, listId, menu, adding, naming, deleting, lists, openAdd, addTo, addToNew, next, take, deleteFile, send } = props.actions
const isFile = computed(() => !!track.value && !!fileOf(track.value))
/** 本機音樂的列表裡，「拿掉」就是刪除檔案，不另外列。 */
const canTake = computed(() => !!listId.value && listId.value !== 'files' && !listId.value.includes(':'))
function name(): void {
  adding.value = false
  naming.value = true
}
function askDelete(): void {
  menu.value = false
  deleting.value = true
}
</script>

<template>
  <BottomSheet v-model:open="menu" :title="track?.title">
    <div class="list">
      <ActionRow icon="next" :label="t('music.menu.next')" data-act="next" @click="next" />
      <ActionRow icon="list-add" :label="t('music.addTo')" data-act="add" @click="openAdd(track)" />
      <ActionRow v-if="track && songLink(track.id)" icon="share" :label="t('music.menu.share')" data-act="share" @click="send" />
      <ActionRow v-if="canTake" icon="close" :label="t(listId === FAVED ? 'music.unfav' : 'music.menu.take')" data-act="take" @click="take" />
      <ActionRow v-if="isFile" icon="trash" danger :label="t('music.menu.deleteFile')" data-act="delete-file" @click="askDelete" />
    </div>
  </BottomSheet>
  <BottomSheet v-model:open="adding" :title="t('music.addTo')">
    <div class="list">
      <ActionRow icon="plus" :label="t('music.library.new')" data-act="new" @click="name" />
      <button v-for="x in lists" :key="x.id" type="button" class="pick" @click="addTo(x)"><CoverTile :item="x" :size="40" /><span class="name">{{ x.name }}</span><span class="n">{{ t('music.library.count', { n: x.count }) }}</span></button>
    </div>
  </BottomSheet>
  <NameSheet v-model:open="naming" :title="t('music.library.new')" @save="addToNew" />
  <ModalDialog v-model:open="deleting" danger :title="t('music.menu.deleteFileAsk', { title: track?.title })" :message="t('music.menu.deleteFileHint')" :confirm-text="t('music.collection.remove')" @confirm="deleteFile" />
</template>

<style scoped>
@layer features {
  .list { display: flex; flex-direction: column; padding-bottom: 8px; }
  .pick { min-height: 56px; display: flex; align-items: center; gap: 12px; border-bottom: 1px solid var(--hairline); color: inherit; text-align: start; }
  .pick:last-child { border-bottom: 0; }
  .name { flex: 1; min-width: 0; font-size: 14.5px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .n { font-size: 12px; opacity: 0.75; }
}
</style>
