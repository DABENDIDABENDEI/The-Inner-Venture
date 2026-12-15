<script setup lang="ts">
// 設置：只放和「美化」無關的東西。最上面是目前用的 API 配置，下面分 AI、手機功能、顯示、資料、進階。
// 桌布、主題、圖示樣式都在桌面上的「美化」App。
import { computed, ref } from 'vue'
import { useI18n } from '@/core/i18n'
import { activeProfile, profiles, setActiveProfile } from '@/core/ai'
import { featureRoute, getFeature, installed, isEnabled, mockMode, setMockMode } from '@/core/feature'
import { AppScreen, ToggleSwitch, showToast } from '@/ui'
import SettingsGroup from '../components/SettingsGroup.vue'
import SettingsRow from '../components/settings/SettingsRow.vue'
import ProfileCard from '../components/settings/ProfileCard.vue'
import ChoiceSheet, { type Choice } from '../components/settings/ChoiceSheet.vue'
import { useAppearance } from '../composables/useAppearance'
import { lockEnabled, setLockEnabled } from '../composables/useLock'
import { useStorageUsage } from '../composables/useStorageUsage'
import { useRelativeTime } from '../composables/useRelativeTime'
import { lastBackup } from '../backup/useBackup'

const { t } = useI18n()
const { size, glassLite, locale, fill } = useAppearance()
const { used } = useStorageUsage()
const relative = useRelativeTime()
const lock = computed({ get: () => lockEnabled.value, set: setLockEnabled })
const mock = computed({ get: () => mockMode.value, set: setMockMode })

const LOCALES: Choice[] = [{ id: 'zh-CN', label: '简体中文' }, { id: 'zh-TW', label: '繁體中文' }]
const sizes = computed<Choice[]>(() => (['small', 'medium', 'large'] as const).map((id) => ({ id, label: t(`shell.settings.size.${id}`) })))
/** 捷徑：打開功能的 App。功能被關掉時不顯示。 */
const shortcuts = computed(() => (['prompts', 'worldbook'] as const)
  .filter((id) => isEnabled(id))
  .map((id) => ({ id, name: t(getFeature(id)?.name ?? id), to: featureRoute(id, 'home') })))

type Sheet = '' | 'api' | 'size' | 'locale'
const sheet = ref<Sheet>('')
const sheetOpen = computed({ get: () => !!sheet.value, set: (v: boolean) => { if (!v) sheet.value = '' } })
const sheetTitle = computed(() => ({ api: t('shell.settings.switchTitle'), size: t('shell.settings.size.title'), locale: t('shell.settings.language'), '': '' })[sheet.value])
const sheetOptions = computed<Choice[]>(() => {
  if (sheet.value === 'api') return profiles.map((p) => ({ id: p.id, label: p.name, sub: p.model }))
  return sheet.value === 'size' ? sizes.value : LOCALES
})
const sheetValue = computed({
  get: () => (sheet.value === 'api' ? activeProfile.value?.id ?? '' : sheet.value === 'size' ? size.value : locale.value),
  set: (id: string) => {
    if (sheet.value === 'api') {
      setActiveProfile(id)
      showToast(t('shell.settings.switched'))
    } else if (sheet.value === 'size') size.value = id
    else locale.value = id
  },
})
const label = (list: Choice[], id: string): string => list.find((c) => c.id === id)?.label ?? ''
</script>

<template>
  <AppScreen screen="settings" :title="t('shell.settings.title')" help="shell.settings.help" back-to="/">
    <ProfileCard :profile="activeProfile" @switch="sheet = 'api'" />

    <SettingsGroup :title="t('shell.settings.sections.ai')">
      <SettingsRow
        icon="sparkle" tint="green" :title="t('shell.settings.apiProfiles')"
        :value="t('shell.settings.apiCount', { n: profiles.length })" :to="{ name: 'settings-api' }"
      />
      <SettingsRow v-for="(s, i) in shortcuts" :key="s.id" :icon="i ? 'book' : 'bulb'" :tint="i ? 'purple' : 'yellow'" :title="s.name" :to="s.to" />
    </SettingsGroup>

    <SettingsGroup :title="t('shell.settings.sections.phone')">
      <SettingsRow icon="lock" tint="orange" :title="t('shell.settings.lock')" :hint="t('shell.settings.lockHint')">
        <ToggleSwitch v-model="lock" :label="t('shell.settings.lock')" />
      </SettingsRow>
      <SettingsRow
        icon="puzzle" tint="blue" :title="t('shell.settings.featureList')"
        :value="t('shell.settings.featureCount', { n: installed.length })" :to="{ name: 'settings-features' }"
      />
    </SettingsGroup>

    <SettingsGroup :title="t('shell.settings.sections.display')">
      <SettingsRow icon="eye" tint="purple" :title="t('shell.settings.size.title')" :value="label(sizes, size)" action @action="sheet = 'size'" />
      <SettingsRow icon="globe" tint="blue" :title="t('shell.settings.language')" :value="label(LOCALES, locale)" action @action="sheet = 'locale'" />
      <SettingsRow icon="drop" tint="gray" :title="t('shell.settings.glassLite')" :hint="t('shell.settings.glassLiteHint')">
        <ToggleSwitch v-model="glassLite" :label="t('shell.settings.glassLite')" />
      </SettingsRow>
      <SettingsRow icon="phone" tint="gray" :title="t('shell.settings.fillWindow')" :hint="t('shell.settings.fillWindowHint')">
        <ToggleSwitch v-model="fill" :label="t('shell.settings.fillWindow')" />
      </SettingsRow>
    </SettingsGroup>

    <SettingsGroup :title="t('shell.settings.sections.data')">
      <SettingsRow icon="upload" tint="blue" :title="t('shell.settings.backup')" :value="lastBackup ? relative(lastBackup) : t('shell.backup.never')" :to="{ name: 'settings-backup' }" />
      <SettingsRow
        icon="archive" tint="gray" :title="t('shell.settings.storage')" :to="{ name: 'settings-storage' }"
        :value="t('shell.settings.storageUsed', { size: used })"
      />
    </SettingsGroup>

    <SettingsGroup :title="t('shell.settings.sections.advanced')">
      <SettingsRow icon="bug" tint="yellow" :title="t('shell.settings.mockMode')" :hint="t('shell.settings.mockModeHint')">
        <ToggleSwitch v-model="mock" :label="t('shell.settings.mockMode')" />
      </SettingsRow>
      <SettingsRow icon="code" tint="pink" :title="t('shell.settings.gallery')" :to="{ name: 'gallery' }" />
    </SettingsGroup>

    <ChoiceSheet v-model:open="sheetOpen" v-model="sheetValue" :title="sheetTitle" :options="sheetOptions" />
  </AppScreen>
</template>
