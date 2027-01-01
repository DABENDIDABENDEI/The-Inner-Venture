<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from '@/core/i18n'
import { mockMode, setMockMode } from '@/core/feature'
import { voiceSettings } from '@/core/voice'
import { AppScreen, Icon, ToggleSwitch } from '@/ui'
import SettingsGroup from '../components/SettingsGroup.vue'
import SettingsRow from '../components/settings/SettingsRow.vue'
import ProfileCard from '../components/settings/ProfileCard.vue'
import QuickLinks from '../components/settings/QuickLinks.vue'
import InlineChoice from '../components/settings/InlineChoice.vue'
import InstallSheet from '../components/settings/InstallSheet.vue'
import { useAppearance } from '../composables/useAppearance'
import { useInstall } from '../composables/useInstall'
import { lockEnabled, passcode } from '../composables/useLock'
import { useStorageUsage } from '../composables/useStorageUsage'
import { useRelativeTime } from '../composables/useRelativeTime'
import { lastBackup } from '../backup/useBackup'

const { t } = useI18n()
const { size, glassLite, locale } = useAppearance()
const { used } = useStorageUsage()
const relative = useRelativeTime()
const way = useInstall()
const installing = ref(false)
const mock = computed({ get: () => mockMode.value, set: setMockMode })
const languages = [{ id: 'zh-CN', label: '简体中文' }, { id: 'zh-TW', label: '繁體中文' }, { id: 'en', label: 'English' }]
const sizes = computed(() => ['small', 'medium', 'large'].map(id => ({ id, label: t(`shell.settings.size.${id}`) })))
</script>

<template>
  <AppScreen screen="settings" :title="t('shell.settings.title')" help="shell.settings.help" back-to="/">
    <div class="layout">
      <div class="stack">
        <div class="ai">
          <ProfileCard />
          <QuickLinks />
        </div>
        <SettingsGroup class="data" :title="t('shell.settings.sections.data')">
          <SettingsRow
            icon="upload" :title="t('shell.settings.backup')" :to="{ name: 'settings-backup' }"
            :value="lastBackup ? relative(lastBackup) : t('shell.backup.never')"
          />
          <SettingsRow
            icon="archive" :title="t('shell.settings.storage')" :to="{ name: 'settings-storage' }"
            :value="t('shell.settings.storageUsed', { size: used })"
          />
        </SettingsGroup>
      </div>
      <div class="stack">
        <SettingsGroup class="display" :title="t('shell.settings.sections.display')">
          <SettingsRow icon="eye" :title="t('shell.settings.size.title')">
            <InlineChoice v-model="size" :title="t('shell.settings.size.title')" :options="sizes" />
          </SettingsRow>
          <SettingsRow icon="globe" :title="t('shell.settings.language')">
            <InlineChoice v-model="locale" :title="t('shell.settings.language')" :options="languages" />
          </SettingsRow>
          <SettingsRow icon="drop" :title="t('shell.settings.glassLite')" :hint="t('shell.settings.glassLiteHint')">
            <ToggleSwitch v-model="glassLite" :label="t('shell.settings.glassLite')" />
          </SettingsRow>
        </SettingsGroup>
        <SettingsGroup class="system" :title="t('shell.settings.sections.phone')">
          <SettingsRow icon="mic" :title="t('shell.voice.title')" :to="{ name: 'settings-voice' }" :value="t(`shell.voice.kinds.${voiceSettings.kind}`)" />
          <SettingsRow icon="help" :title="t('shell.help.name')" :to="{ name: 'help' }" />
          <SettingsRow v-if="way !== 'done'" icon="phone" data-act="install" :title="t('shell.install.title')" action @action="installing = true" />
          <SettingsRow v-else icon="phone" :title="t('shell.install.title')" :value="t('shell.install.done')" />
          <SettingsRow icon="lock" :title="t('shell.lock.title')" :to="{ name: 'settings-lock' }" :value="t(passcode ? 'shell.lock.withCode' : lockEnabled ? 'shell.lock.on' : 'shell.lock.off')" />
        </SettingsGroup>
        <details class="advanced">
          <summary><Icon name="code" :size="21" />{{ t('shell.settings.sections.advanced') }}<Icon name="down" :size="18" /></summary>
          <SettingsRow icon="bug" :title="t('shell.settings.mockMode')" :hint="t('shell.settings.mockModeHint')">
            <ToggleSwitch v-model="mock" :label="t('shell.settings.mockMode')" />
          </SettingsRow>
          <SettingsRow icon="palette" :title="t('shell.settings.gallery')" :to="{ name: 'gallery' }" />
        </details>
      </div>
    </div>
    <InstallSheet v-model:open="installing" :way="way" />
  </AppScreen>
</template>

<style scoped>
@layer components {
  .layout, .ai { display: grid; gap: 16px; grid-template-columns: minmax(0, 1fr); }
  .stack { display: contents; }
  .data { order: 1; }
  .advanced { order: 2; }
  .ai { container-type: inline-size; align-content: start; }
  .advanced {
    background: var(--settings-surface); border: 1px solid var(--settings-border); border-radius: 20px;
    color: var(--settings-text); box-shadow: var(--settings-shadow); overflow: hidden; container-type: inline-size;
  }
  summary { display: flex; align-items: center; gap: 12px; padding: 0 var(--row-pad); min-height: 56px; font-size: 15px; cursor: pointer; }
  summary::-webkit-details-marker { display: none; }
  summary svg { color: var(--settings-primary); }
  summary svg:last-child { margin-left: auto; }
  details[open] summary svg:last-child { rotate: 180deg; }
  summary:hover { background: var(--ghost-bg); }
  @container settings (min-width: 760px) {
    .layout { grid-template-columns: minmax(0, .95fr) minmax(0, 1.05fr); gap: 24px; }
    .stack { display: grid; grid-template-columns: minmax(0, 1fr); align-content: start; gap: 20px; }
  }
}
</style>
