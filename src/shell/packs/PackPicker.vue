<script setup lang="ts">
// 挑美化包：上面三支小手機是現在的樣子，點一支就改那個地方；下面是可以換的，內建的和自製的排在一起，點了立刻換。
import { computed } from 'vue'
import { useI18n } from '@/core/i18n'
import { resolvedTheme } from '@/core/theme'
import { Icon, ToggleSwitch, useKept } from '@/ui'
import { packAt, photoAt, picks, showsPhoto } from '../customize/store'
import MiniPhone from './MiniPhone.vue'
import { hasIcons, known, myPacks, photoIn } from './mine'
import { PACKS, PACK_PLACES, isMine, type PackId, type PackPlace } from './packs'
import { usePackName } from './usePack'

const { t } = useI18n()
/** 去製作或編輯再回來時，還停在同一個位置。 */
const place = useKept<PackPlace>('pack-place', 'home')
const packName = usePackName()
const choices = computed<PackId[]>(() => [...PACKS, ...myPacks.value.map((p) => p.id)])
const placeName = (p: PackPlace): string => t(`shell.packs.places.${p}`)
const now = computed(() => known(picks[place.value]))
const photoOf = (p: PackId): string => (showsPhoto(place.value) ? photoIn(p, resolvedTheme.value === 'dark') : '')
const same = computed(() => PACK_PLACES.every((p) => known(picks[p]) === now.value))
const icons = computed({ get: () => picks.icons, set: (v: boolean) => { picks.icons = v } })

function everywhere(): void {
  const pack = now.value
  for (const p of PACK_PLACES) picks[p] = pack
}
</script>

<template>
  <div class="places" role="group" :aria-label="t('shell.packs.where')" data-part="pack-places">
    <button
      v-for="p in PACK_PLACES" :key="p" type="button" class="place" :data-place="p" :aria-pressed="place === p" :data-state="place === p ? 'on' : 'off'" @click="place = p"
    >
      <span class="phone"><MiniPhone :place="p" :pack="packAt(p)" :art="p === 'home' ? picks.home : undefined" :photo="showsPhoto(p) ? photoAt(p) : ''" /></span>
      <span class="where">{{ placeName(p) }}</span>
      <span class="now">{{ packName(known(picks[p])) }}</span>
    </button>
  </div>
  <div class="head">
    <h3>{{ t(`shell.packs.of.${place}`) }}</h3>
    <RouterLink data-part="pack-new" :to="{ name: 'pack-edit', params: { id: 'new' }, query: { place } }"><Icon name="plus" :size="15" />{{ t('shell.maker.title') }}</RouterLink>
  </div>
  <div class="packs" role="group" :aria-label="t(`shell.packs.of.${place}`)">
    <div v-for="p in choices" :key="p" class="cell">
      <button type="button" class="pack" :data-pack-id="p" :aria-pressed="now === p" :data-state="now === p ? 'on' : 'off'" @click="picks[place] = p">
        <span class="thumb"><MiniPhone :place="place" :pack="p" :photo="photoOf(p)" /><span v-if="now === p" class="tick"><Icon name="check" :size="13" /></span></span>
        <span class="name">{{ packName(p) }}</span>
      </button>
      <RouterLink v-if="isMine(p)" class="edit" :to="{ name: 'pack-edit', params: { id: p } }" :aria-label="t('shell.maker.editNamed', { name: packName(p) })"><span><Icon name="edit" :size="14" /></span></RouterLink>
    </div>
  </div>
  <div v-if="place === 'home' && hasIcons(picks.home)" class="row" data-part="pack-icons"><span>{{ t('shell.packs.iconsOnly') }}</span><ToggleSwitch v-model="icons" :label="t('shell.packs.iconsOnly')" /></div>
  <button type="button" class="all" :disabled="same" @click="everywhere">{{ t('shell.packs.everywhere', { name: packName(now) }) }}</button>
</template>

<style scoped>
@layer components {
  .places, .packs { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; }
  .place { display: flex; flex-direction: column; align-items: center; gap: 1px; padding: 8px 8px 10px; border: 1.5px solid transparent; border-radius: 22px; color: inherit; }
  .place[data-state='on'] { border-color: var(--control); background: var(--ghost-bg); }
  .phone { width: 100%; max-width: 104px; height: 142px; margin-bottom: 6px; }
  .where { font-size: 13.5px; font-weight: var(--weight-medium); }
  .now, .name { max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .now { font-size: 11.5px; color: var(--text-soft); }
  .head { margin: -6px 0 -12px; display: flex; align-items: center; justify-content: space-between; gap: 8px; }
  h3 { font-size: 14px; font-weight: var(--weight-medium); }
  .head a { min-height: 44px; display: flex; align-items: center; gap: 4px; font-size: 13px; white-space: nowrap; color: var(--accent); text-decoration: none; }
  .cell { position: relative; min-width: 0; }
  .pack { width: 100%; min-width: 0; display: flex; flex-direction: column; align-items: center; gap: 6px; font-size: 12px; color: inherit; }
  .thumb { position: relative; width: 100%; max-width: 104px; height: 124px; border-radius: 16px; }
  .pack[data-state='on'] .thumb { outline: 2px solid var(--control); outline-offset: 2px; }
  .tick { position: absolute; right: -5px; top: -5px; width: 22px; height: 22px; display: grid; place-items: center; border-radius: 50%; background: var(--pill-bg); color: var(--pill-text); }
  /* 按的範圍比看到的圓大。 */
  .edit { position: absolute; right: calc(50% - min(50%, 52px) - 6px); top: 86px; width: 44px; height: 44px; display: grid; place-items: center; color: var(--text); }
  .edit span { width: 28px; height: 28px; display: grid; place-items: center; border: 1px solid var(--ghost-border); border-radius: 50%; background: var(--glass-solid); }
  .row { display: flex; align-items: center; justify-content: space-between; gap: 12px; min-height: 40px; font-size: 12.5px; }
  .all { min-height: 40px; padding: 6px 16px; border: 1px solid var(--ghost-border); border-radius: 20px; background: var(--ghost-bg); color: inherit; font-size: 12.5px; }
  .all:disabled { opacity: 0.45; }
  @container phone (max-width: 359px) { .places, .packs { gap: 6px; } .place { padding: 6px 4px 8px; } }
  @container phone (min-width: 700px) { .packs { grid-template-columns: repeat(6, minmax(0, 1fr)); } .places { max-width: 460px; } }
}
</style>
