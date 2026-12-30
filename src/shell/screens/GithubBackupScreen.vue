<script setup lang="ts">
// 連接 GitHub 私人倉庫：建倉庫、建令牌、貼上來。連接時先確認倉庫是私人的、可以寫入。
import { computed, ref } from 'vue'
import { useI18n } from '@/core/i18n'
import { AppScreen, GlassButton, ModalDialog, showToast, TextField, ToggleSwitch, useBack } from '@/ui'
import SettingsGroup from '../components/SettingsGroup.vue'
import SettingsRow from '../components/settings/SettingsRow.vue'
import { tryGithub } from '../backup/auto/github'
import { parseRepo } from '../backup/auto/githubApi'
import { problemOf } from '../backup/auto/types'
import { connectGithub, useAutoBackup } from '../backup/useAutoBackup'

const NEW_REPO = 'https://github.com/new?name=baby-backup&visibility=private'
const NEW_TOKEN = 'https://github.com/settings/personal-access-tokens/new?name=baby-backup&contents=write'
const { t } = useI18n()
const back = useBack(() => '/settings/backup')
const { auto, repo: saved, status } = useAutoBackup()
const repo = ref(saved.value)
const token = ref('')
const busy = ref(false)
const problem = ref('')
const leaving = ref(false)
const ready = computed(() => !!repo.value.trim() && !!token.value.trim() && !busy.value)

async function connect(): Promise<void> {
  const name = parseRepo(repo.value)
  problem.value = name ? '' : t('shell.backup.auto.github.badRepo')
  if (!name || !ready.value) return
  busy.value = true
  const setting = { repo: name, token: token.value.trim() }
  try {
    await tryGithub(setting)
    connectGithub(setting)
    showToast(t('shell.backup.auto.github.connected'))
    void back()
  } catch (err) { problem.value = t(`shell.backup.auto.problem.${problemOf(err)}`) } finally { busy.value = false }
}
function leave(): void {
  connectGithub(undefined)
  saved.value = ''
  repo.value = ''
}
</script>

<template>
  <AppScreen screen="settings-backup-github" :title="t('shell.backup.auto.place.github')" back-to="/settings/backup">
    <template v-if="saved">
      <SettingsGroup :note="t('shell.backup.auto.github.leaveNote')">
        <SettingsRow icon="cloud" tint="purple" :title="saved" :hint="status('github')">
          <ToggleSwitch v-model="auto.places.github" :label="t('shell.backup.auto.place.github')" />
        </SettingsRow>
        <SettingsRow icon="trash" tint="pink" data-act="leave" :title="t('shell.backup.auto.github.leave')" action @action="leaving = true" />
      </SettingsGroup>
      <ModalDialog v-model:open="leaving" :title="t('shell.backup.auto.github.leaveTitle')" :message="t('shell.backup.auto.github.leaveNote')" :confirm-text="t('shell.backup.auto.github.leave')" danger @confirm="leave" />
    </template>
    <template v-else>
      <SettingsGroup :title="t('shell.backup.auto.github.how')">
        <ol class="steps">
          <li>{{ t('shell.backup.auto.github.step1') }}<a :href="NEW_REPO" target="_blank" rel="noopener noreferrer">{{ t('shell.backup.auto.github.newRepo') }}</a></li>
          <li>{{ t('shell.backup.auto.github.step2') }}<a :href="NEW_TOKEN" target="_blank" rel="noopener noreferrer">{{ t('shell.backup.auto.github.newToken') }}</a></li>
          <li>{{ t('shell.backup.auto.github.step3') }}</li>
        </ol>
      </SettingsGroup>
      <SettingsGroup :note="t('shell.backup.auto.github.privacy')">
        <form class="form" @submit.prevent="connect">
          <TextField v-model="repo" :label="t('shell.backup.auto.github.repo')" :placeholder="t('shell.backup.auto.github.repoHint')" keyboard="url" autocomplete="off" />
          <TextField v-model="token" type="password" :label="t('shell.backup.auto.github.token')" placeholder="github_pat_…" autocomplete="off" />
          <p v-if="problem" class="bad" role="status">{{ problem }}</p>
          <GlassButton type="submit" block :disabled="!ready">{{ t(busy ? 'shell.backup.auto.github.checking' : 'shell.backup.auto.github.connect') }}</GlassButton>
        </form>
      </SettingsGroup>
    </template>
  </AppScreen>
</template>

<style scoped>
@layer components {
  .steps { margin: 0; padding: 8px var(--row-pad) 12px calc(var(--row-pad) + 20px); display: grid; gap: 10px; font-size: 14px; line-height: 1.65; list-style: decimal; }
  .steps a { display: block; width: fit-content; padding: 4px 0; color: var(--accent); }
  .form { padding: 10px var(--row-pad) 14px; display: grid; gap: 14px; }
  .bad { font-size: 13px; line-height: 1.6; color: var(--danger); }
}
</style>
