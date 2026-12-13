<script setup lang="ts">
import { useI18n } from '@/core/i18n'
import { AppScreen } from '@/ui'
import SettingsGroup from '../components/SettingsGroup.vue'
import FeatureToggleRow from '../components/FeatureToggleRow.vue'
import { useFeatureToggles } from '../composables/useFeatureToggles'

const { t } = useI18n()
const { rows } = useFeatureToggles()
</script>

<template>
  <AppScreen screen="settings-features" :title="t('shell.features.title')">
    <SettingsGroup :title="t('shell.features.installed')" :note="t('shell.features.note')">
      <FeatureToggleRow v-for="row in rows" :key="row.id" v-bind="row" />
    </SettingsGroup>
  </AppScreen>
</template>
