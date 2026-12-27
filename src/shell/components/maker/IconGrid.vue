<script setup lang="ts">
// 製作美化包的「圖示」：可以先套用一整套，再點單個 App 換掉；可以上傳自己的圖片。
import { computed, ref } from 'vue'
import { useI18n } from '@/core/i18n'
import { BottomSheet, Icon, type IconName } from '@/ui'
import { resolveItems, type ResolvedApp } from '../../composables/useHomeItems'
import type { PackDraft } from '../../composables/usePackDraft'
import { allApps } from '../../layout/wideLayout'
import { iconFrom } from '../../packs/mine'
import { PACKS, artOf, artTone, iconName, packArts } from '../../packs/packs'
import { usePackName } from '../../packs/usePack'
import ArtPicker from '../customize/ArtPicker.vue'
import UploadButton from './UploadButton.vue'

const draft = defineModel<PackDraft>({ required: true })
const props = defineProps<{ upload: (app: string, file: File) => Promise<void> }>()
const { t } = useI18n()
const packName = usePackName()
const list = resolveItems(allApps([])).filter((x): x is ResolvedApp => x.kind === 'app').map((x) => ({ id: iconName(x.key), icon: x.icon as IconName, label: x.label }))
const apps = computed(() => list.map((a) => ({ ...a, ...iconFrom(draft.value.icons[a.id]) })))
const sets = PACKS.filter((p) => packArts(p).length)
/** 換成某一套的全部圖示；空的是全部用線條圖示。 */
function useSet(pack?: (typeof sets)[number]): void {
  draft.value.icons = pack ? Object.fromEntries(list.filter((a) => artOf(pack, a.id)).map((a) => [a.id, `${pack}/${a.id}`])) : {}
}

const chosen = ref('')
const open = computed({ get: () => !!chosen.value, set: (v) => { if (!v) chosen.value = '' } })
const current = computed(() => apps.value.find((a) => a.id === chosen.value))
const art = computed({
  get: () => draft.value.icons[chosen.value] ?? '',
  set: (v) => { if (v) draft.value.icons[chosen.value] = v; else delete draft.value.icons[chosen.value] },
})
async function uploaded(file: File): Promise<void> { await props.upload(chosen.value, file) }
</script>

<template>
  <div class="sets" role="group" :aria-label="t('shell.maker.iconSet')">
    <span>{{ t('shell.maker.iconSet') }}</span>
    <button type="button" class="chip" data-icon-set="line" @click="useSet()">{{ t('shell.edit.srcLine') }}</button>
    <button v-for="p in sets" :key="p" type="button" class="chip" :data-icon-set="p" @click="useSet(p)">{{ packName(p, true) }}</button>
  </div>
  <div class="grid">
    <button v-for="a in apps" :key="a.id" type="button" class="app" :data-icon-of="a.id" :aria-label="t('shell.maker.changeIcon', { name: t(a.label) })" @click="chosen = a.id">
      <span class="tile" :class="{ art: a.art }" :data-tone="artTone(a.art)">
        <img v-if="a.img || a.art" :src="a.img || a.art" alt="" :class="{ own: a.img }" draggable="false"><Icon v-else :name="a.line || a.icon" :size="24" />
      </span>
      <span class="name">{{ t(a.label) }}</span>
    </button>
  </div>
  <BottomSheet v-model:open="open" :title="current ? t(current.label) : ''">
    <div class="choose">
      <UploadButton class="up" :pick="uploaded"><Icon name="upload" :size="18" />{{ t('shell.edit.upload') }}</UploadButton>
      <ArtPicker v-model="art" :auto="t('shell.maker.defaultIcon')" />
    </div>
  </BottomSheet>
</template>

<style scoped>
@layer components {
  .sets { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; font-size: 13px; }
  .chip { min-height: 36px; padding: 0 14px; border: 1px solid var(--ghost-border); border-radius: 18px; background: var(--ghost-bg); color: inherit; font-size: 13px; }
  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(68px, 1fr)); gap: 14px 8px; }
  .app { min-width: 0; display: flex; flex-direction: column; align-items: center; gap: 6px; font-size: 12px; color: inherit; }
  .tile { width: 54px; height: 54px; display: grid; place-items: center; overflow: hidden; border: 1px solid var(--ghost-border); border-radius: 16px; background: var(--ghost-bg); }
  .tile.art { padding: 2px; border-color: transparent; background: var(--art-plate, none); }
  .tile[data-tone] { background: var(--plate); }
  .tile img { display: block; width: 100%; height: 100%; }
  .own { object-fit: cover; }
  .name { max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .choose { display: flex; flex-direction: column; gap: 16px; padding-bottom: 8px; }
  .up { min-height: 44px; display: flex; align-items: center; justify-content: center; gap: 8px; border: 1px dashed var(--ghost-border); border-radius: 22px; background: var(--ghost-bg); color: inherit; font-size: 14px; }
}
</style>
