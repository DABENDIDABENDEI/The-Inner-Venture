<script setup lang="ts">
// 儲存空間：用了多少、各類設定佔多少；重設桌面排版、刪除這台裝置上的所有資料（確認兩次）。
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from '@/core/i18n'
import { clearAllSettings, clearContent, clearDevice, settingSizes } from '@/core/storage'
import { AppScreen, ModalDialog, showToast } from '@/ui'
import SettingsGroup from '../components/SettingsGroup.vue'
import SettingsRow, { type RowTint } from '../components/settings/SettingsRow.vue'
import { formatBytes, groupSizes, type SizeGroup } from '../backup/backupFile'
import { resetLayout } from '../layout/layoutStore'
import { useStorageUsage } from '../composables/useStorageUsage'
import type { IconName } from '@/ui'

const { t } = useI18n()
const router = useRouter()
const { used, quota, percent } = useStorageUsage()
const sizes = ref(groupSizes(settingSizes()))
const total = computed(() => Object.values(sizes.value).reduce((a, b) => a + b, 0))
const ROWS: { id: SizeGroup; icon: IconName; tint: RowTint }[] = [
  { id: 'layout', icon: 'phone', tint: 'blue' }, { id: 'beautify', icon: 'sparkle', tint: 'pink' },
  { id: 'api', icon: 'bolt', tint: 'green' }, { id: 'features', icon: 'puzzle', tint: 'purple' }, { id: 'other', icon: 'gear', tint: 'gray' },
]
const step = ref<'' | 'layout' | 'wipe1' | 'wipe2'>('')
const open = (s: typeof step.value) => computed({ get: () => step.value === s, set: (v: boolean) => { if (!v && step.value === s) step.value = '' } })
const layoutOpen = open('layout')
const wipe1 = open('wipe1')
const wipe2 = open('wipe2')

function doResetLayout(): void {
  resetLayout()
  sizes.value = groupSizes(settingSizes())
  showToast(t('shell.storage.layoutDone'))
}
async function wipe(): Promise<void> {
  try {
    await clearContent()
    await clearDevice()
  } catch { return showToast(t('common.error')) }
  clearAllSettings()
  void router.replace('/').then(() => location.reload())
}
</script>

<template>
  <AppScreen screen="settings-storage" :title="t('shell.settings.storage')" back-to="/settings">
    <SettingsGroup :title="t('shell.storage.usage')">
      <div class="usage" data-part="storage-usage">
        <div class="nums"><span class="big">{{ used }}</span><span v-if="quota" class="of">{{ t('shell.storage.of', { quota }) }}</span></div>
        <div v-if="percent !== null" class="bar" role="meter" :aria-valuenow="percent" aria-valuemin="0" aria-valuemax="100" :aria-label="t('shell.storage.usage')">
          <span :style="{ width: `${Math.max(percent, 1)}%` }" />
        </div>
      </div>
    </SettingsGroup>
    <SettingsGroup :title="t('shell.storage.detail')" :note="t('shell.storage.detailNote', { total: formatBytes(total) })">
      <SettingsRow v-for="r in ROWS" :key="r.id" :icon="r.icon" :tint="r.tint" :title="t(`shell.storage.groups.${r.id}`)" :value="formatBytes(sizes[r.id])" />
    </SettingsGroup>
    <SettingsGroup :title="t('shell.storage.maintain')" :note="t('shell.storage.wipeNote')">
      <SettingsRow icon="reset" tint="blue" :title="t('shell.storage.resetLayout')" :hint="t('shell.storage.resetLayoutHint')" action @action="step = 'layout'" />
      <SettingsRow icon="trash" tint="pink" :title="t('shell.storage.wipe')" action @action="step = 'wipe1'" />
    </SettingsGroup>
    <ModalDialog v-model:open="layoutOpen" :title="t('shell.storage.resetLayout')" :message="t('shell.storage.resetLayoutBody')" @confirm="doResetLayout" />
    <ModalDialog v-model:open="wipe1" :title="t('shell.storage.wipeTitle')" :message="t('shell.storage.wipeBody')" :confirm-text="t('shell.storage.next')" danger @confirm="step = 'wipe2'" />
    <ModalDialog v-model:open="wipe2" :title="t('shell.storage.wipeTitle2')" :message="t('shell.storage.wipeBody2')" :confirm-text="t('shell.storage.wipe')" danger @confirm="wipe" />
  </AppScreen>
</template>

<style scoped>
@layer components {
  .usage { padding: 14px var(--row-pad) 16px; display: flex; flex-direction: column; gap: 10px; }
  .nums { display: flex; align-items: baseline; gap: 8px; }
  .big { font-size: 26px; font-weight: var(--weight-light, 300); }
  .of { font-size: 12px; opacity: 0.75; }
  .bar { height: 8px; border-radius: 4px; background: var(--ghost-bg); border: 1px solid var(--ghost-border); overflow: hidden; }
  .bar span { display: block; height: 100%; border-radius: inherit; background: var(--pill-bg); }
}
</style>
