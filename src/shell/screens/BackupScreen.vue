<script setup lang="ts">
// 備份與還原：匯出成一個檔案（預設不含 API 密鑰），或從檔案還原。
import { computed, ref } from 'vue'
import { formatDateTime, useI18n } from '@/core/i18n'
import { AppScreen, GlassButton, Icon, ModalDialog, ToggleSwitch } from '@/ui'
import SettingsGroup from '../components/SettingsGroup.vue'
import SettingsRow from '../components/settings/SettingsRow.vue'
import { lastBackup, useBackup } from '../backup/useBackup'
import { useRelativeTime } from '../composables/useRelativeTime'

const { t } = useI18n()
const { pending, exportFile, pick, restore } = useBackup()
const relative = useRelativeTime()
const secrets = ref(false)
const input = ref<HTMLInputElement | null>(null)
const confirming = computed({ get: () => !!pending.value, set: (v: boolean) => { if (!v) pending.value = null } })
const summary = computed(() => pending.value && t('shell.backup.confirmBody', {
  time: pending.value.createdAt ? formatDateTime(new Date(pending.value.createdAt)) : '—',
  n: Object.keys(pending.value.settings).length,
  keys: t(pending.value.secrets ? 'shell.backup.withKeys' : 'shell.backup.withoutKeys'),
}))
function onFile(e: Event): void {
  const el = e.target as HTMLInputElement
  void pick(el.files?.[0])
  el.value = ''
}
</script>

<template>
  <AppScreen screen="settings-backup" :title="t('shell.settings.backup')" help="shell.backup.help" back-to="/settings">
    <SettingsGroup :title="t('shell.backup.export')" :note="t('shell.backup.scope')">
      <SettingsRow icon="clock" tint="gray" :title="t('shell.backup.last')" :value="lastBackup ? relative(lastBackup) : t('shell.backup.never')" />
      <SettingsRow icon="lock" tint="orange" :title="t('shell.backup.secrets')" :hint="t('shell.backup.secretsHint')">
        <ToggleSwitch v-model="secrets" :label="t('shell.backup.secrets')" />
      </SettingsRow>
      <div class="pad">
        <GlassButton block @click="exportFile(secrets)"><Icon name="upload" :size="16" />{{ t('shell.backup.download') }}</GlassButton>
      </div>
    </SettingsGroup>
    <SettingsGroup :title="t('shell.backup.restore')" :note="t('shell.backup.restoreNote')">
      <div class="pad">
        <GlassButton variant="ghost" block @click="input?.click()"><Icon name="archive" :size="16" />{{ t('shell.backup.pick') }}</GlassButton>
        <input ref="input" type="file" accept="application/json,.json" class="file" :aria-label="t('shell.backup.pick')" @change="onFile">
      </div>
    </SettingsGroup>
    <ModalDialog
      v-model:open="confirming" :title="t('shell.backup.confirmTitle')" :message="summary ?? ''"
      :confirm-text="t('shell.backup.confirm')" danger @confirm="restore"
    />
  </AppScreen>
</template>

<style scoped>
@layer components {
  .pad { padding: 12px var(--row-pad) 14px; }
  .file { display: none; }
}
</style>
