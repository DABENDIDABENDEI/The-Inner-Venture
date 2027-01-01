<script setup lang="ts">
// 桌布：淺色／深色各一張（可換、可拿掉），要不要也放在聊天和其他 App 後面，模糊、暗度。
import { computed } from 'vue'
import { useI18n } from '@/core/i18n'
import { Icon, RangeField, ToggleSwitch, showToast } from '@/ui'
import { deskPack, packAt, wallpaper } from '../../customize/store'
import { PACK_PLACES, isMine } from '../../packs/packs'
import { paperOf, photoIn } from '../../packs/mine'
import { usePackName } from '../../packs/usePack'
import { shrinkImage } from '../../customize/images'

const { t } = useI18n()
const SLOTS = ['day', 'night'] as const
const inChat = computed({ get: () => wallpaper.chat, set: (v: boolean) => { wallpaper.chat = v } })
const inApps = computed({ get: () => wallpaper.apps, set: (v: boolean) => { wallpaper.apps = v } })
/** 桌面用的美化包自己帶了照片時，會蓋過這裡選的，要換得去編輯那一包。 */
const own = computed(() => (isMine(deskPack.value) && (photoIn(deskPack.value, false) || photoIn(deskPack.value, true)) ? deskPack.value : undefined))
const packName = usePackName()
const shown = (k: 'day' | 'night'): string => (own.value ? photoIn(own.value, k === 'night') : wallpaper[k])
const hasPhoto = computed(() => !!(wallpaper.day || wallpaper.night || PACK_PLACES.some((p) => photoIn(packAt(p), false))))
/** 純色的底沒有東西可以調；玻璃的漸層可以調暗。 */
const dimmable = computed(() => hasPhoto.value || PACK_PLACES.some((p) => packAt(p) === 'glass'))
async function pick(k: 'day' | 'night', e: Event): Promise<void> {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return
  try {
    wallpaper[k] = await shrinkImage(file, 1280, 0.82)
  } catch {
    showToast(t('shell.edit.uploadFailed'))
  }
}
</script>

<template>
  <div class="two">
    <div v-for="k in SLOTS" :key="k" class="slot">
      <component :is="own ? 'span' : 'label'" class="pic" :style="{ background: shown(k) ? `url(&quot;${shown(k)}&quot;) center / cover` : paperOf(deskPack)[k] }">
        <span v-if="!own" class="chip"><Icon name="image" :size="15" />{{ t(wallpaper[k] ? 'shell.studio.change' : 'shell.studio.choosePhoto') }}</span>
        <input v-if="!own" type="file" accept="image/*" class="file" :aria-label="t('shell.studio.photoFor', { name: t(`shell.studio.${k}`) })" @change="pick(k, $event)">
      </component>
      <div class="under">
        <span>{{ t(`shell.studio.${k}`) }}</span>
        <button v-if="!own && wallpaper[k]" type="button" class="mini" @click="wallpaper[k] = ''">{{ t('shell.studio.useDefault') }}</button>
      </div>
    </div>
  </div>
  <div v-if="own" class="row"><span>{{ t('shell.studio.wallOwn', { name: packName(own) }) }}</span><RouterLink class="mini" :to="{ name: 'pack-edit', params: { id: own } }">{{ t('shell.maker.edit') }}</RouterLink></div>
  <template v-if="hasPhoto">
    <div class="row"><span>{{ t('shell.studio.wallInChat') }}</span><ToggleSwitch v-model="inChat" :label="t('shell.studio.wallInChat')" /></div>
    <div class="row"><span>{{ t('shell.studio.wallInApps') }}</span><ToggleSwitch v-model="inApps" :label="t('shell.studio.wallInApps')" /></div>
    <h3 class="sec">{{ t('shell.studio.onDesk') }}</h3>
    <RangeField v-if="deskPack !== 'glass'" v-model="wallpaper.veil" :label="t('shell.studio.veil')" :min="0" :max="95" unit="%" />
    <RangeField v-model="wallpaper.card" :label="t('shell.studio.cardClear')" :min="0" :max="90" unit="%" />
    <RangeField v-model="wallpaper.cardBlur" :label="t('shell.studio.cardBlur')" :min="0" :max="24" unit=" px" />
    <p v-if="wallpaper.cardBlur" class="note">{{ t('shell.studio.cardBlurNote') }}</p>
    <h3 class="sec">{{ t('shell.studio.photoItself') }}</h3>
    <RangeField v-model="wallpaper.blur" :label="t('shell.studio.blur')" :min="0" :max="40" unit=" px" />
  </template>
  <RangeField v-if="dimmable" v-model="wallpaper.dim" :label="t('shell.studio.dim')" :min="0" :max="80" unit="%" />
</template>

<style scoped>
@layer components {
  .two { display: grid; grid-template-columns: repeat(2, minmax(0, 160px)); justify-content: center; gap: 16px; }
  .slot { display: flex; flex-direction: column; gap: 8px; }
  .pic { position: relative; height: 230px; display: grid; place-items: center; border-radius: 20px; border: 1px solid var(--ghost-border); cursor: pointer; }
  .pic:focus-within { outline: 2px solid var(--accent); outline-offset: 2px; }
  .chip { min-height: 34px; padding: 0 13px; display: flex; align-items: center; gap: 6px; border-radius: 17px; border: 1px solid var(--ghost-border); background: var(--glass-solid); color: var(--text); font-size: 12px; text-shadow: none; }
  .under { min-height: 30px; display: flex; align-items: center; justify-content: space-between; gap: 6px; font-size: 12.5px; }
  a.mini { flex: none; display: flex; align-items: center; text-decoration: none; }
  .mini { height: 30px; padding: 0 12px; border: 1px solid var(--ghost-border); border-radius: 15px; background: var(--ghost-bg); font-size: 11.5px; color: inherit; }
  .row { display: flex; align-items: center; justify-content: space-between; gap: 12px; min-height: 40px; font-size: 12.5px; }
  .sec { margin: 6px 0 -6px; font-size: 12px; font-weight: var(--weight-regular); letter-spacing: 1px; color: var(--text-soft); }
  .note { margin: -6px 0 0; font-size: 12px; line-height: 1.6; color: var(--text-soft); }
  .file { position: absolute; width: 1px; height: 1px; opacity: 0; overflow: hidden; }
}
</style>
