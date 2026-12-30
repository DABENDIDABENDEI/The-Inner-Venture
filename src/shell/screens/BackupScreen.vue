<script setup lang="ts">
// 備份與還原：內容和設定存成一個檔案（預設不含 API 密鑰），或從檔案還原。還原前自動留一份，可以退回。
import { computed, ref } from 'vue'
import { useI18n } from '@/core/i18n'
import { AppScreen, GlassButton, Icon, ModalDialog, ToggleSwitch } from '@/ui'
import SettingsGroup from '../components/SettingsGroup.vue'
import SettingsRow from '../components/settings/SettingsRow.vue'
import AutoBackupGroup from '../backup/AutoBackupGroup.vue'
import { formatBytes } from '../backup/backupFile'
import RestoreSheet from '../backup/RestoreSheet.vue'
import SavedBackups from '../backup/SavedBackups.vue'
import { summarize } from '../backup/summary'
import { lastBackup, useBackup } from '../backup/useBackup'
import { useRelativeTime } from '../composables/useRelativeTime'

const { t } = useI18n()
const { counts, images, undo, pending, busy, progress, exportFile, pick, openSaved, restore, goBack, forget } = useBackup()
const relative = useRelativeTime()
const items = computed(() => summarize(counts.value, t))
const secrets = ref(false)
const withImages = ref(true)
const browsing = ref(false)
const asking = ref<'' | 'back' | 'forget'>('')
const ask = (what: 'back' | 'forget') => computed({ get: () => asking.value === what, set: (v: boolean) => { if (!v && asking.value === what) asking.value = '' } })
const backOpen = ask('back')
const forgetOpen = ask('forget')
const input = ref<HTMLInputElement | null>(null)
const packing = computed(() => (progress.all ? t('shell.backup.packingImages', { n: progress.n, all: progress.all }) : t('shell.backup.packing')))
function onFile(e: Event): void {
  const el = e.target as HTMLInputElement
  void pick(el.files?.[0])
  el.value = ''
}
</script>

<template>
  <AppScreen screen="settings-backup" :title="t('shell.settings.backup')" help="shell.backup.help" back-to="/settings">
    <SettingsGroup v-if="undo" :title="t('shell.backup.undo')" :note="t('shell.backup.undoHint', { time: relative(undo) })">
      <div class="pad two">
        <GlassButton variant="ghost" :disabled="!!busy" @click="asking = 'forget'">{{ t('shell.backup.undoDrop') }}</GlassButton>
        <GlassButton :disabled="!!busy" @click="asking = 'back'"><Icon name="reset" :size="16" />{{ t('shell.backup.undoGo') }}</GlassButton>
      </div>
    </SettingsGroup>
    <AutoBackupGroup />
    <SettingsGroup :title="t('shell.backup.export')">
      <SettingsRow icon="clock" tint="gray" :title="t('shell.backup.last')" :value="lastBackup ? relative(lastBackup) : t('shell.backup.never')" />
      <div class="pad contents">
        <h3 class="sub">{{ t('shell.backup.contents') }}</h3>
        <ul class="chips">
          <li v-for="x in items" :key="x.id" :data-item="x.id"><Icon :name="x.icon" :size="16" /><span>{{ x.name }}</span><b>{{ x.amount }}</b></li>
          <li><Icon name="gear" :size="16" /><span>{{ t('shell.backup.settings') }}</span></li>
        </ul>
        <p v-if="!items.length" class="none">{{ t('shell.backup.nothing') }}</p>
      </div>
      <SettingsRow icon="image" tint="blue" :title="t('shell.backup.images')" :hint="images.n ? t('shell.backup.imagesHint', { n: images.n, size: formatBytes(images.bytes) }) : t('shell.backup.noImages')">
        <ToggleSwitch v-model="withImages" :label="t('shell.backup.images')" />
      </SettingsRow>
      <SettingsRow icon="lock" tint="orange" :title="t('shell.backup.secrets')" :hint="t('shell.backup.secretsHint')">
        <ToggleSwitch v-model="secrets" :label="t('shell.backup.secrets')" />
      </SettingsRow>
      <div class="pad">
        <GlassButton block data-act="export" :disabled="!!busy" @click="exportFile({ secrets, images: withImages })"><Icon name="upload" :size="16" />{{ busy === 'pack' ? packing : t('shell.backup.download') }}</GlassButton>
      </div>
    </SettingsGroup>
    <SettingsGroup :title="t('shell.backup.restore')" :note="t('shell.backup.restoreNote')">
      <div class="pad stack">
        <GlassButton variant="ghost" block data-act="saved" :disabled="!!busy" @click="browsing = true"><Icon name="clock" :size="16" />{{ t('shell.backup.auto.saved') }}</GlassButton>
        <GlassButton variant="ghost" block :disabled="!!busy" @click="input?.click()"><Icon name="archive" :size="16" />{{ t(busy === 'read' ? 'shell.backup.reading' : 'shell.backup.pick') }}</GlassButton>
        <!-- 不限制檔案類型：有些手機會把備份檔當成別的類型，變成灰色選不到。內容讀進來再檢查。 -->
        <input ref="input" type="file" class="file" :aria-label="t('shell.backup.pick')" @change="onFile">
      </div>
    </SettingsGroup>
    <SavedBackups v-model:open="browsing" :busy="busy === 'read'" @pick="openSaved($event).then(() => { browsing = false })" />
    <RestoreSheet :backup="pending" :now="counts" :busy="busy === 'restore'" @close="pending = null" @restore="restore" />
    <ModalDialog v-model:open="backOpen" :title="t('shell.backup.undoTitle')" :message="t('shell.backup.undoBody')" :confirm-text="t('shell.backup.undoGo')" danger @confirm="goBack" />
    <ModalDialog v-model:open="forgetOpen" :title="t('shell.backup.dropTitle')" :message="t('shell.backup.dropBody')" :confirm-text="t('shell.backup.undoDrop')" @confirm="forget" />
  </AppScreen>
</template>

<style scoped>
@layer components {
  .pad { padding: 12px var(--row-pad) 14px; }
  .two { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
  .stack { display: grid; gap: 10px; }
  .contents { padding-top: 6px; }
  .sub { margin-bottom: 8px; font-size: 13px; font-weight: 400; color: var(--settings-muted); }
  .chips { display: flex; flex-wrap: wrap; gap: 8px; }
  .chips li { min-height: 36px; display: inline-flex; align-items: center; flex-wrap: wrap; gap: 2px 7px; padding: 6px 13px; border-radius: 18px; background: var(--ghost-bg); font-size: 13.5px; }
  .chips b { font-weight: 400; color: var(--settings-muted); }
  .none { margin-top: 10px; font-size: 13px; line-height: 1.6; color: var(--settings-muted); }
  .file { display: none; }
}
</style>
