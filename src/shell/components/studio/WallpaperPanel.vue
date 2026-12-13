<script setup lang="ts">
// 桌布：白天／夜間各一張（可換、可拿掉），模糊、暗度。
import { useI18n } from '@/core/i18n'
import { showToast } from '@/ui'
import PanelHead from './PanelHead.vue'
import RangeField from '../customize/RangeField.vue'
import { wallpaper } from '../../customize/store'
import { shrinkImage } from '../../customize/images'

const { t } = useI18n()
const SLOTS = [{ k: 'day', bg: 'linear-gradient(180deg, #4C7DB2 0%, #8790B8 70%, #B48BA8 100%)' }, { k: 'night', bg: 'linear-gradient(180deg, #0E1433 0%, #2B3A78 80%, #3A4B8E 100%)' }] as const
async function pick(k: 'day' | 'night', e: Event): Promise<void> {
  const file = (e.target as HTMLInputElement).files?.[0]
  if (!file) return
  try {
    wallpaper[k] = await shrinkImage(file, 1280, 0.82)
  } catch {
    showToast(t('shell.edit.uploadFailed'))
  }
}
</script>

<template>
  <PanelHead :title="t('shell.studio.tabs.wall')" whisper="wallpaper" />
  <div class="two">
    <div v-for="s in SLOTS" :key="s.k" class="slot">
      <span class="pic" :style="{ background: wallpaper[s.k] ? `url(&quot;${wallpaper[s.k]}&quot;) center / cover` : s.bg }" aria-hidden="true" />
      <div class="row">
        <span>{{ t(`shell.studio.${s.k}`) }}</span>
        <button v-if="wallpaper[s.k]" type="button" class="mini ghosty" @click="wallpaper[s.k] = ''">{{ t('shell.studio.useDefault') }}</button>
        <label class="mini">{{ t('shell.studio.change') }}<input type="file" accept="image/*" class="file" @change="pick(s.k, $event)"></label>
      </div>
    </div>
  </div>
  <RangeField v-model="wallpaper.blur" :label="t('shell.studio.blur')" :min="0" :max="40" unit=" px" />
  <RangeField v-model="wallpaper.dim" :label="t('shell.studio.dim')" :min="0" :max="80" unit="%" />
</template>

<style scoped>
@layer components {
  .two { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
  .slot { display: flex; flex-direction: column; gap: 8px; }
  .pic { height: 196px; border-radius: 20px; border: 1px solid var(--glass-border); box-shadow: 0 0 10px var(--hairline); }
  .row { display: flex; align-items: center; gap: 6px; font-size: 12px; }
  .row > span { flex: 1; }
  .mini { position: relative; height: 30px; padding: 0 12px; border: 1px solid var(--ghost-border); border-radius: 15px; background: var(--ghost-bg); font-size: 11.5px; display: flex; align-items: center; cursor: pointer; color: inherit; }
  .ghosty { opacity: 0.75; }
  .mini:focus-within { outline: 2px solid var(--accent); }
  .file { position: absolute; width: 1px; height: 1px; opacity: 0; overflow: hidden; }
}
</style>
