<script setup lang="ts">
// 鎖屏和通知：鎖屏、密碼、離開多久重新鎖上、鎖屏上顯示什麼，還有圖示數字和系統通知。
import { computed, ref } from 'vue'
import { useI18n } from '@/core/i18n'
import { notifyOn, notifyState, setNotify } from '@/core/notify'
import { AppScreen, showToast, TextField, ToggleSwitch } from '@/ui'
import CodeSheet from '../components/lock/CodeSheet.vue'
import SettingsGroup from '../components/SettingsGroup.vue'
import InlineChoice from '../components/settings/InlineChoice.vue'
import SettingsRow from '../components/settings/SettingsRow.vue'
import { badges } from '../composables/useInbox'
import { clearCode, lockEnabled, lockNow, lockOptions, NOTICES, passcode, RELOCK, setHint, setLockEnabled, setLockOptions, type NoticeShow, type Relock } from '../composables/useLock'

const { t } = useI18n()
const sheet = ref(false)
const mode = ref<'set' | 'ask'>('set')
let then = (): void => {}
function confirm(kind: 'set' | 'ask', done: () => void): void {
  mode.value = kind
  then = done
  sheet.value = true
}
/** 有密碼時，關閉鎖屏要先輸入密碼。 */
const lock = computed({
  get: () => lockEnabled.value,
  set: (on) => { if (!on && passcode.value) confirm('ask', () => setLockEnabled(false)); else setLockEnabled(on) },
})
const after = computed({ get: () => lockOptions.value.after as string, set: (v) => setLockOptions({ after: v as Relock }) })
const show = computed({ get: () => lockOptions.value.show as string, set: (v) => setLockOptions({ show: v as NoticeShow }) })
const afters = computed(() => (Object.keys(RELOCK) as Relock[]).map((id) => ({ id, label: t(`shell.lock.after.${id}`) })))
const shows = computed(() => NOTICES.map((id) => ({ id, label: t(`shell.lock.show.${id}`) })))
const hint = computed({ get: () => passcode.value?.hint ?? '', set: setHint })
const change = (): void => confirm('set', () => showToast(t('shell.lock.saved')))
const remove = (): void => confirm('ask', () => { clearCode(); showToast(t('shell.lock.removed')) })
const system = computed({
  get: () => notifyOn.value,
  set: async (on) => { if (!await setNotify(on)) showToast(t('shell.lock.denied'), 'error', 5000) },
})
</script>

<template>
  <AppScreen screen="settings-lock" :title="t('shell.lock.title')" help="shell.lock.help" back-to="/settings">
    <SettingsGroup :title="t('shell.settings.lock')">
      <SettingsRow icon="lock" :title="t('shell.settings.lock')" :hint="t('shell.settings.lockHint')"><ToggleSwitch v-model="lock" :label="t('shell.settings.lock')" /></SettingsRow>
      <template v-if="lockEnabled">
        <div class="field"><span>{{ t('shell.lock.after.title') }}</span><InlineChoice v-model="after" :title="t('shell.lock.after.title')" :options="afters" /></div>
        <SettingsRow icon="eye" :title="t('shell.lock.preview')" action @action="lockNow" />
      </template>
    </SettingsGroup>
    <SettingsGroup v-if="lockEnabled" :title="t('shell.lock.code')" :note="t('shell.lock.codeNote')">
      <SettingsRow icon="lock" :title="t(passcode ? 'shell.lock.change' : 'shell.lock.set')" :value="t(passcode ? 'shell.lock.on' : 'shell.lock.off')" action data-act="set-code" @action="change" />
      <template v-if="passcode">
        <div class="field"><TextField v-model="hint" :label="t('shell.lock.hintLabel')" :placeholder="t('shell.lock.hintPh')" /></div>
        <SettingsRow icon="unlock" tint="pink" :title="t('shell.lock.remove')" action data-act="clear-code" @action="remove" />
      </template>
    </SettingsGroup>
    <SettingsGroup :title="t('shell.lock.notices')" :note="t('shell.lock.systemNote')">
      <div v-if="lockEnabled" class="field"><span>{{ t('shell.lock.show.title') }}</span><InlineChoice v-model="show" :title="t('shell.lock.show.title')" :options="shows" /></div>
      <SettingsRow icon="grid" :title="t('shell.lock.badges')"><ToggleSwitch v-model="badges" :label="t('shell.lock.badges')" /></SettingsRow>
      <SettingsRow icon="bell" :title="t('shell.lock.system')" :hint="t(notifyState === 'unsupported' ? 'shell.lock.systemNone' : 'shell.lock.systemHint')"><ToggleSwitch v-if="notifyState !== 'unsupported'" v-model="system" :label="t('shell.lock.system')" /></SettingsRow>
    </SettingsGroup>
    <CodeSheet v-model:open="sheet" :mode="mode" @done="then()" />
  </AppScreen>
</template>

<style scoped>
@layer components {
  .field { padding: 10px var(--row-pad) 12px; display: flex; flex-direction: column; gap: 8px; font-size: 15px; }
  .field > :deep(.choices) { overflow-x: auto; scrollbar-width: none; }
}
</style>
