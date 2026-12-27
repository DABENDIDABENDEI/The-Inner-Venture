<script setup lang="ts">
// 主題：淺色／深色／跟隨系統，加上自己存的主題；主題碼匯入匯出。
import { computed, ref } from 'vue'
import { useI18n } from '@/core/i18n'
import { setThemeMode, themeMode, type ThemeMode } from '@/core/theme'
import { Icon, ModalDialog, TextField, showToast } from '@/ui'
import PackPicker from '../../packs/PackPicker.vue'
import { PAPERS } from '../../packs/packs'
import PanelHead from './PanelHead.vue'
import { applyTheme, removeTheme, saveCurrentAsTheme, savedThemes, snapshotNow } from '../../customize/themes'
import { appPack } from '../../customize/store'
import { decodeTheme, encodeTheme } from '../../customize/themeCode'

const { t } = useI18n()
const builtin = computed((): { v: ThemeMode; key: string; bg: string }[] => {
  const { day, night, auto } = PAPERS[appPack.value]
  return [{ v: 'light', key: 'themeLight', bg: day }, { v: 'dark', key: 'themeDark', bg: night }, { v: 'auto', key: 'themeAuto', bg: auto ?? `linear-gradient(135deg, ${day} 50%, ${night} 50%)` }]
})
const naming = ref(false)
const importing = ref(false)
const name = ref('')
const code = ref('')
const count = computed(() => savedThemes.value.length)

function save(): void {
  saveCurrentAsTheme(name.value.trim() || t('shell.studio.myTheme', { n: count.value + 1 }))
  name.value = ''
  showToast(t('shell.studio.themeSaved'))
}
async function exportCode(): Promise<void> {
  const text = encodeTheme(snapshotNow(t('shell.studio.myTheme', { n: count.value + 1 })))
  try {
    await navigator.clipboard.writeText(text)
    showToast(t('shell.studio.codeCopied'))
  } catch {
    code.value = text
    importing.value = true
  }
}
function importCode(): void {
  const snap = decodeTheme(code.value)
  if (!snap) return showToast(t('shell.studio.codeBad'))
  applyTheme(snap)
  savedThemes.value = [...savedThemes.value, snap]
  code.value = ''
  showToast(t('shell.studio.codeApplied', { name: snap.name }))
}
</script>

<template>
  <PanelHead :title="t('shell.packs.title')" />
  <PackPicker />
  <p class="note">{{ t('shell.packs.note') }}</p>
  <PanelHead :title="t('shell.studio.tabs.theme')" />
  <div class="cards">
    <button v-for="b in builtin" :key="b.v" type="button" class="card" :aria-pressed="themeMode === b.v" :data-state="themeMode === b.v ? 'on' : 'off'" @click="setThemeMode(b.v)">
      <span class="sw" :style="{ background: b.bg }" aria-hidden="true" />{{ t(`shell.settings.${b.key}`) }}
    </button>
    <div v-for="(s, i) in savedThemes" :key="`${s.name}-${i}`" class="card mine">
      <button type="button" class="apply" @click="applyTheme(s)"><span class="sw custom" aria-hidden="true" />{{ s.name }}</button>
      <button type="button" class="x" :aria-label="t('shell.studio.removeTheme', { name: s.name })" @click="removeTheme(i)"><Icon name="close" :size="14" /></button>
    </div>
  </div>
  <button type="button" class="wide" @click="naming = true"><Icon name="plus" :size="16" />{{ t('shell.studio.saveAsTheme') }}</button>
  <div class="two">
    <button type="button" class="half" @click="importing = true">{{ t('shell.studio.importCode') }}</button>
    <button type="button" class="half" @click="exportCode">{{ t('shell.studio.exportCode') }}</button>
  </div>
  <ModalDialog v-model:open="naming" :title="t('shell.studio.saveAsTheme')" @confirm="save">
    <TextField v-model="name" :label="t('shell.studio.themeName')" :placeholder="t('shell.studio.myTheme', { n: count + 1 })" />
  </ModalDialog>
  <ModalDialog v-model:open="importing" :title="t('shell.studio.importCode')" :message="t('shell.studio.codeHint')" @confirm="importCode">
    <TextField v-model="code" multiline :rows="4" :label="t('shell.studio.code')" placeholder="BABY1:…" />
  </ModalDialog>
</template>

<style scoped>
@layer components {
  .note { font-size: 11.5px; line-height: 1.6; opacity: 0.8; }
  .cards { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; }
  .card { position: relative; display: flex; flex-direction: column; align-items: center; gap: 6px; font-size: 12px; color: inherit; }
  .sw { width: 100%; height: 120px; border-radius: 18px; border: 1px solid var(--glass-border); box-shadow: 0 0 8px rgb(var(--halo-rgb) / 0.35); }
  .custom { background: var(--swatch-mine); }
  .card[data-state='on'] .sw { box-shadow: 0 0 0 2px var(--glass-solid), 0 0 0 3.5px var(--text), 0 0 16px rgb(var(--halo-rgb) / 0.7); }
  .apply { width: 100%; display: flex; flex-direction: column; align-items: center; gap: 6px; color: inherit; font-size: 12px; }
  .x { position: absolute; right: -6px; top: -6px; width: 24px; height: 24px; border-radius: 50%; background: var(--glass-solid); border: 1px solid var(--glass-border); display: flex; align-items: center; justify-content: center; color: inherit; }
  .wide { height: 40px; border: 1px dashed var(--ghost-border); border-radius: 20px; display: flex; align-items: center; justify-content: center; gap: 6px; font-size: 12.5px; color: inherit; }
  .two { display: flex; gap: 10px; }
  .half { flex: 1; height: 40px; border: 1px solid var(--ghost-border); border-radius: 20px; background: var(--ghost-bg); font-size: 12.5px; color: inherit; }
}
</style>
