<script setup lang="ts">
// 製作或編輯自己的美化包：上面三支小手機邊改邊變，下面分顏色、圖示、桌布。按保存才生效。
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from '@/core/i18n'
import { AppScreen, EmptyState, ModalDialog, SegPick, UnsavedDialog, showToast, useBack, useLeaveGuard } from '@/ui'
import ColorFields from '../components/maker/ColorFields.vue'
import IconGrid from '../components/maker/IconGrid.vue'
import PhotoFields from '../components/maker/PhotoFields.vue'
import { usePackDraft } from '../composables/usePackDraft'
import { showsPhoto } from '../customize/store'
import MiniPhone from '../packs/MiniPhone.vue'
import { pictureUrl } from '../packs/mine'
import { PACK_PLACES, type PackPlace } from '../packs/packs'

const { t } = useI18n()
const route = useRoute()
const back = useBack(() => '/beautify')
const id = String(route.params.id)
const fresh = id === 'new'
const place = PACK_PLACES.find((p) => p === route.query.place) ?? 'home'
const { found, draft, dirty, mode, preview, fallbackName, uploadIcon, uploadPhoto, save, remove, NAME_MAX } = usePackDraft(id, place)
const { asking, discard } = useLeaveGuard(() => dirty.value)

const modes = computed(() => ([['light', 'day'], ['dark', 'night']] as const).map(([v, key]) => ({ v, label: t(`shell.studio.${key}`) })))
const tab = ref<'color' | 'icon' | 'photo'>('color')
const tabs = computed(() => (['color', 'icon', 'photo'] as const).map((v) => ({ v, label: t(`shell.maker.tabs.${v}`) })))
const photo = computed(() => {
  const { day, night } = draft.photo
  return pictureUrl(mode.value === 'dark' ? night ?? day : day ?? night)
})
const photoOf = (p: PackPlace): string => (showsPhoto(p) ? photo.value : '')

const busy = ref(false)
const confirming = ref(false)
async function finish(run: () => Promise<void>, done: string, ...gone: string[]): Promise<void> {
  if (busy.value) return
  busy.value = true
  try {
    await run()
    showToast(t(done))
    await back(...gone)
  } catch (err) {
    console.warn('[packs] save failed', err)
    showToast(t('common.error'), 'error')
  } finally { busy.value = false }
}
const store = (): Promise<void> => finish(save, 'shell.maker.saved')
</script>

<template>
  <AppScreen screen="pack-edit" :title="t(fresh ? 'shell.maker.title' : 'shell.maker.edit')" help="shell.maker.help" back-to="/beautify" :scroll="false">
    <template v-if="fresh || found" #end><button type="button" class="save" :disabled="busy" @click="store">{{ t('common.save') }}</button></template>
    <EmptyState v-if="!fresh && !found" :text="t('shell.maker.missing')" />
    <div v-else class="make">
      <div class="show">
        <div class="phones" data-part="pack-preview" role="img" :aria-label="t('shell.maker.preview')">
          <span v-for="p in PACK_PLACES" :key="p" class="phone"><MiniPhone :place="p" pack="plain" :draft="preview" :photo="photoOf(p)" /><small>{{ t(`shell.packs.places.${p}`) }}</small></span>
        </div>
        <div class="line">
          <input v-model="draft.name" class="name" type="text" :maxlength="NAME_MAX" :placeholder="fallbackName" :aria-label="t('shell.maker.name')">
          <SegPick v-model="mode" :options="modes" :label="t('shell.studio.mode')" data-part="pack-mode" />
        </div>
      </div>
      <div class="edit">
        <SegPick v-model="tab" :options="tabs" :label="t('shell.studio.tabsLabel')" block data-part="pack-tabs" />
        <div class="fields">
          <ColorFields v-if="tab === 'color'" v-model="draft" :mode="mode" />
          <IconGrid v-else-if="tab === 'icon'" v-model="draft" :upload="uploadIcon" />
          <PhotoFields v-else v-model="draft" :upload="uploadPhoto" />
          <button v-if="found" type="button" class="remove" @click="confirming = true">{{ t('shell.maker.remove') }}</button>
        </div>
      </div>
    </div>
    <ModalDialog
      v-model:open="confirming" danger :title="t('shell.maker.removeTitle', { name: found?.name })" :message="t('shell.maker.removeHint')"
      :confirm-text="t('shell.maker.remove')" @confirm="finish(remove, 'shell.maker.removed', id)"
    />
    <UnsavedDialog v-model:open="asking" @save="store" @discard="discard" />
  </AppScreen>
</template>

<style scoped>
@layer components {
  .save { min-width: 56px; min-height: 40px; font-size: 16px; font-weight: var(--weight-medium); color: var(--accent); }
  .save:disabled { opacity: 0.5; }
  .make { height: 100%; display: flex; flex-direction: column; gap: 14px; }
  .show { flex: none; display: flex; flex-direction: column; gap: 12px; }
  .phones { display: grid; grid-template-columns: repeat(3, minmax(0, 104px)); justify-content: space-evenly; gap: 10px; }
  .phone { height: 160px; display: flex; flex-direction: column; align-items: center; gap: 5px; }
  .phone > :first-child { flex: 1; min-height: 0; }
  .phone small { font-size: 12px; color: var(--text-soft); }
  .line { display: flex; align-items: center; gap: 10px; }
  .name { flex: 1; min-width: 0; height: 40px; padding: 0 14px; border: 1px solid var(--ghost-border); border-radius: 20px; background: var(--ghost-bg); color: inherit; font-size: 16px; }
  .line :deep([data-part='segment'] button) { height: 34px; }
  .edit { flex: 1; min-height: 0; display: flex; flex-direction: column; gap: 12px; }
  .edit > :deep([data-part='segment']) { flex: none; }
  .edit > :deep([data-part='segment'] button) { height: 34px; font-size: 13px; }
  .fields { flex: 1; min-height: 0; overflow-y: auto; overscroll-behavior: contain; scrollbar-width: none; display: flex; flex-direction: column; gap: 16px; padding: 4px 0 20px; }
  .fields > :deep(*) { flex-shrink: 0; }
  .remove { align-self: center; min-height: 44px; padding: 0 20px; font-size: 14px; color: var(--danger); }
  @container phone (max-height: 600px) { .phones { grid-template-columns: repeat(3, minmax(0, 84px)); } .phone { height: 134px; } .make { gap: 10px; } .show { gap: 8px; } }
  @container phone (min-width: 700px) {
    .make { display: grid; grid-template: minmax(0, 1fr) / minmax(0, 340px) minmax(0, 1fr); gap: 28px; }
    .show { min-height: 0; overflow-y: auto; scrollbar-width: none; }
    .edit { max-width: 620px; }
  }
}
</style>
