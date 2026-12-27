<script setup lang="ts">
// 挑美化包：上面三支小手機是現在的樣子，點一支就改那個地方；下面是可以換的，點了立刻換。
import { computed, ref } from 'vue'
import { useI18n } from '@/core/i18n'
import { resolvedTheme } from '@/core/theme'
import { Icon, ToggleSwitch } from '@/ui'
import { packAt, picks, wallpaper } from '../customize/store'
import MiniPhone from './MiniPhone.vue'
import { PACKS, PACK_PLACES, hasArts, type PackId, type PackPlace } from './packs'

const { t } = useI18n()
const place = ref<PackPlace>('home')
const packName = (p: PackId): string => t(`shell.packs.names.${p}`)
const placeName = (p: PackPlace): string => t(`shell.packs.places.${p}`)
const photo = computed(() => (resolvedTheme.value === 'dark' ? wallpaper.night : wallpaper.day))
const photoAt = (p: PackPlace): string | undefined => (photo.value && (p === 'home' || wallpaper[p]) ? photo.value : undefined)
const same = computed(() => PACK_PLACES.every((p) => picks[p] === picks[place.value]))
const icons = computed({ get: () => picks.icons, set: (v: boolean) => { picks.icons = v } })

function everywhere(): void {
  const pack = picks[place.value]
  for (const p of PACK_PLACES) picks[p] = pack
}
</script>

<template>
  <div class="places" role="group" :aria-label="t('shell.packs.where')" data-part="pack-places">
    <button
      v-for="p in PACK_PLACES" :key="p" type="button" class="place" :data-place="p" :aria-pressed="place === p" :data-state="place === p ? 'on' : 'off'" @click="place = p"
    >
      <span class="phone"><MiniPhone :place="p" :pack="packAt(p)" :art="p === 'home' ? picks.home : undefined" :photo="photoAt(p)" /></span>
      <span class="where">{{ placeName(p) }}</span>
      <span class="now">{{ packName(picks[p]) }}</span>
    </button>
  </div>
  <h3 class="head">{{ t(`shell.packs.of.${place}`) }}</h3>
  <div class="packs" role="group" :aria-label="t(`shell.packs.of.${place}`)">
    <button
      v-for="p in PACKS" :key="p" type="button" class="pack" :data-pack-id="p" :aria-pressed="picks[place] === p" :data-state="picks[place] === p ? 'on' : 'off'" @click="picks[place] = p"
    >
      <span class="thumb"><MiniPhone :place="place" :pack="p" /><span v-if="picks[place] === p" class="tick"><Icon name="check" :size="13" /></span></span>
      <span>{{ packName(p) }}</span>
    </button>
  </div>
  <div v-if="place === 'home' && hasArts(picks.home)" class="row" data-part="pack-icons"><span>{{ t('shell.packs.iconsOnly') }}</span><ToggleSwitch v-model="icons" :label="t('shell.packs.iconsOnly')" /></div>
  <button type="button" class="all" :disabled="same" @click="everywhere">{{ t('shell.packs.everywhere', { name: packName(picks[place]) }) }}</button>
</template>

<style scoped>
@layer components {
  .places, .packs { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; }
  .place { display: flex; flex-direction: column; align-items: center; gap: 1px; padding: 8px 8px 10px; border: 1.5px solid transparent; border-radius: 22px; color: inherit; }
  .place[data-state='on'] { border-color: var(--control); background: var(--ghost-bg); }
  .phone { width: 100%; max-width: 104px; height: 142px; margin-bottom: 6px; }
  .where { font-size: 13.5px; font-weight: var(--weight-medium); }
  .now { font-size: 11.5px; color: var(--text-soft); }
  .head { margin: 2px 0 -4px; font-size: 14px; font-weight: var(--weight-medium); }
  .pack { display: flex; flex-direction: column; align-items: center; gap: 6px; font-size: 12px; color: inherit; }
  .thumb { position: relative; width: 100%; max-width: 104px; height: 124px; border-radius: 16px; }
  .pack[data-state='on'] .thumb { outline: 2px solid var(--control); outline-offset: 2px; }
  .tick { position: absolute; right: -5px; top: -5px; width: 22px; height: 22px; display: grid; place-items: center; border-radius: 50%; background: var(--pill-bg); color: var(--pill-text); }
  .row { display: flex; align-items: center; justify-content: space-between; gap: 12px; min-height: 40px; font-size: 12.5px; }
  .all { min-height: 40px; padding: 6px 16px; border: 1px solid var(--ghost-border); border-radius: 20px; background: var(--ghost-bg); color: inherit; font-size: 12.5px; }
  .all:disabled { opacity: 0.45; }
  @container phone (max-width: 359px) { .places, .packs { gap: 6px; } .place { padding: 6px 4px 8px; } }
  @container phone (min-width: 700px) { .packs { grid-template-columns: repeat(6, minmax(0, 1fr)); } .places { max-width: 460px; } }
}
</style>
