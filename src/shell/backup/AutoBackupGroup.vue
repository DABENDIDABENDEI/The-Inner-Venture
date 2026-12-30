<script setup lang="ts">
// 自動備份：開關、多久一次、放在哪裡。
import { computed } from 'vue'
import { useI18n } from '@/core/i18n'
import { GlassButton, Icon, SegPick, ToggleSwitch } from '@/ui'
import SettingsGroup from '../components/SettingsGroup.vue'
import SettingsRow from '../components/settings/SettingsRow.vue'
import { EVERY } from './auto/state'
import { useAutoBackup } from './useAutoBackup'

const { t } = useI18n()
const { auto, marks, working, folder, folderSupported, repo, status, now, useFolder, changeFolder } = useAutoBackup()
const every = computed({ get: () => String(auto.every), set: (v) => { auto.every = Number(v) } })
const options = computed(() => EVERY.map((n) => ({ v: String(n), label: t(`shell.backup.auto.every.d${n}`) })))
const away = computed(() => auto.places.folder || auto.places.github)
</script>

<template>
  <SettingsGroup :title="t('shell.backup.auto.title')" :note="t('shell.backup.auto.note')" data-group="auto-backup">
    <SettingsRow icon="refresh" tint="green" :title="t('shell.backup.auto.title')" :hint="t('shell.backup.auto.hint')">
      <ToggleSwitch v-model="auto.on" :label="t('shell.backup.auto.title')" />
    </SettingsRow>
    <template v-if="auto.on">
      <div class="pad often"><SegPick v-model="every" block :options="options" :label="t('shell.backup.auto.often')" /></div>
      <SettingsRow icon="phone" tint="gray" data-place="local" :title="t('shell.backup.auto.place.local')" :hint="status('local', t('shell.backup.auto.localHint'))">
        <ToggleSwitch v-model="auto.places.local" :label="t('shell.backup.auto.place.local')" />
      </SettingsRow>
      <SettingsRow icon="cloud" tint="purple" data-place="github" :title="t('shell.backup.auto.place.github')" :hint="repo ? status('github', repo) : t('shell.backup.auto.githubHint')" :to="{ name: 'settings-backup-github' }" />
      <SettingsRow v-if="folderSupported" icon="archive" tint="orange" data-place="folder" :title="t('shell.backup.auto.place.folder')" :hint="folder ? status('folder', folder) : t('shell.backup.auto.folderHint')">
        <ToggleSwitch :model-value="auto.places.folder" :label="t('shell.backup.auto.place.folder')" @update:model-value="useFolder($event)" />
      </SettingsRow>
      <div v-if="folderSupported && folder && auto.places.folder" class="pad side">
        <GlassButton v-if="marks.folder?.problem === 'permission'" size="sm" @click="useFolder(true)">{{ t('shell.backup.auto.allow') }}</GlassButton>
        <GlassButton size="sm" variant="ghost" @click="changeFolder">{{ t('shell.backup.auto.change') }}</GlassButton>
      </div>
      <SettingsRow v-if="away" icon="image" tint="blue" :title="t('shell.backup.auto.images')" :hint="t('shell.backup.auto.imagesHint')">
        <ToggleSwitch v-model="auto.images" :label="t('shell.backup.auto.images')" />
      </SettingsRow>
      <div class="pad">
        <GlassButton block variant="ghost" data-act="backup-now" :disabled="working" @click="now"><Icon name="bolt" :size="16" />{{ t(working ? 'shell.backup.auto.working' : 'shell.backup.auto.now') }}</GlassButton>
      </div>
    </template>
  </SettingsGroup>
</template>

<style scoped>
@layer components {
  .pad { padding: 12px var(--row-pad) 14px; }
  .often { padding-top: 4px; }
  .side { padding-top: 0; display: flex; justify-content: flex-end; gap: 8px; }
  :deep(.hint) { white-space: pre-line; overflow-wrap: anywhere; }
}
</style>
