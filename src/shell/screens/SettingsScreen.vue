<script setup lang="ts">
import { useI18n } from '@/core/i18n'
import { mockMode, setMockMode, installed } from '@/core/feature'
import { AppScreen, SegmentTabs, ToggleSwitch, AsyncBlock, AvatarBlob } from '@/ui'
import { computed } from 'vue'
import SettingsGroup from '../components/SettingsGroup.vue'
import SettingsItem from '../components/SettingsItem.vue'
import { useAppearance } from '../composables/useAppearance'
import { useApiProfiles } from '../composables/useApiProfiles'

const { t } = useI18n()
const { theme, glassLite, locale, fill } = useAppearance()
const { data: profiles, loading, error, reload } = useApiProfiles()
const themeTabs = computed(() => [
  { id: 'light', label: t('shell.settings.themeLight') },
  { id: 'dark', label: t('shell.settings.themeDark') },
  { id: 'auto', label: t('shell.settings.themeAuto') },
])
const localeTabs = [{ id: 'zh-CN', label: '简体中文' }, { id: 'zh-TW', label: '繁體中文' }]
const mock = computed({ get: () => mockMode.value, set: setMockMode })
</script>

<template>
  <AppScreen screen="settings" :title="t('shell.settings.title')" back-to="/">
    <SettingsGroup :title="t('shell.settings.api')" :note="t('shell.settings.apiNote')">
      <AsyncBlock :loading="loading" :error="error" :empty="!profiles?.length" @retry="reload">
        <SettingsItem v-for="(p, i) in profiles" :key="p.id" :title="p.name" :hint="`${p.model} · ${p.slots.join(' / ')}`">
          <AvatarBlob :seed="i + 2" :size="32" shape="round" />
        </SettingsItem>
      </AsyncBlock>
    </SettingsGroup>

    <SettingsGroup :title="t('shell.settings.appearance')">
      <SettingsItem :title="t('shell.studio.title')" :hint="t('shell.settings.studioHint')" :to="{ name: 'theme-studio' }" />
      <SettingsItem :title="t('shell.settings.theme')" stacked>
        <SegmentTabs v-model="theme" :items="themeTabs" :label="t('shell.settings.theme')" />
      </SettingsItem>
      <SettingsItem :title="t('shell.settings.glassLite')" :hint="t('shell.settings.glassLiteHint')">
        <ToggleSwitch v-model="glassLite" :label="t('shell.settings.glassLite')" />
      </SettingsItem>
      <SettingsItem :title="t('shell.settings.fillWindow')" :hint="t('shell.settings.fillWindowHint')">
        <ToggleSwitch v-model="fill" :label="t('shell.settings.fillWindow')" />
      </SettingsItem>
    </SettingsGroup>

    <SettingsGroup :title="t('shell.settings.language')">
      <SettingsItem :title="t('shell.settings.language')" stacked>
        <SegmentTabs v-model="locale" :items="localeTabs" :label="t('shell.settings.language')" />
      </SettingsItem>
    </SettingsGroup>

    <SettingsGroup :title="t('shell.settings.features')">
      <SettingsItem :title="t('shell.settings.featureList')" :hint="t('shell.settings.featureCount', { n: installed.length })" :to="{ name: 'settings-features' }" />
    </SettingsGroup>

    <SettingsGroup :title="t('shell.settings.developer')">
      <SettingsItem :title="t('shell.settings.mockMode')" :hint="t('shell.settings.mockModeHint')">
        <ToggleSwitch v-model="mock" :label="t('shell.settings.mockMode')" />
      </SettingsItem>
      <SettingsItem :title="t('shell.settings.gallery')" :to="{ name: 'gallery' }" />
    </SettingsGroup>
  </AppScreen>
</template>
