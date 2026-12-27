<script setup lang="ts">
// 主題：淺色／深色／跟隨系統，桌面、聊天、其他 App 各用哪一套美化包，自己存的主題；主題碼匯入匯出。
import { computed, ref } from 'vue'
import { useI18n } from '@/core/i18n'
import { setThemeMode, themeMode, type ThemeMode } from '@/core/theme'
import { Icon, ModalDialog, SegPick, TextField, showToast } from '@/ui'
import PackPicker from '../../packs/PackPicker.vue'
import MiniPhone from '../../packs/MiniPhone.vue'
import PanelHead from './PanelHead.vue'
import { applyTheme, removeTheme, saveCurrentAsTheme, savedThemes, snapshotNow } from '../../customize/themes'
import { decodeTheme, encodeTheme, type ThemeSnapshot } from '../../customize/themeCode'

const { t } = useI18n()
const modes = computed(() => ([['light', 'themeLight'], ['dark', 'themeDark'], ['auto', 'themeAuto']] as [ThemeMode, string][]).map(([v, key]) => ({ v, label: t(`shell.settings.${key}`) })))
const mode = computed({ get: () => themeMode.value, set: setThemeMode })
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
function use(s: ThemeSnapshot): void {
  applyTheme(s)
  showToast(t('shell.studio.codeApplied', { name: s.name }))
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
  <SegPick v-model="mode" :options="modes" :label="t('shell.studio.mode')" block data-part="theme-mode" />
  <PackPicker />
  <PanelHead :title="t('shell.studio.mine')" class="mine-head" />
  <div v-if="count" class="cards">
    <div v-for="(s, i) in savedThemes" :key="`${s.name}-${i}`" class="card">
      <button type="button" class="apply" @click="use(s)"><span class="sw"><MiniPhone place="home" :pack="s.pack ?? 'glass'" /></span>{{ s.name }}</button>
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
  .mine-head { margin-top: 6px; padding-top: 16px; border-top: 1px solid var(--hairline); }
  .cards { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; }
  @container phone (min-width: 700px) { .cards { grid-template-columns: repeat(6, minmax(0, 1fr)); } }
  .card { position: relative; }
  .apply { width: 100%; display: flex; flex-direction: column; align-items: center; gap: 6px; color: inherit; font-size: 12px; }
  .sw { width: 100%; max-width: 104px; height: 124px; }
  .x { position: absolute; right: -6px; top: -6px; width: 24px; height: 24px; border-radius: 50%; background: var(--glass-solid); border: 1px solid var(--glass-border); display: flex; align-items: center; justify-content: center; color: inherit; }
  .wide { height: 40px; border: 1px dashed var(--ghost-border); border-radius: 20px; display: flex; align-items: center; justify-content: center; gap: 6px; font-size: 12.5px; color: inherit; }
  .two { display: flex; gap: 10px; }
  .half { flex: 1; height: 40px; border: 1px solid var(--ghost-border); border-radius: 20px; background: var(--ghost-bg); font-size: 12.5px; color: inherit; }
}
</style>
