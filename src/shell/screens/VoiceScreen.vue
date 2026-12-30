<script setup lang="ts">
// 語音設定：角色的聲音由誰來念、怎麼聽你說話。每位角色用哪個聲音在聊天資訊裡選。
import { computed, ref } from 'vue'
import { useI18n } from '@/core/i18n'
import { clearClips, hush, listVoices, say, setVoice, setVoiceApi, setVoiceKey, speaking, unlockVoice, VoiceError, voiceKeys, voiceReady, voiceSettings, type EarKind, type VoiceKind, type VoiceOption } from '@/core/voice'
import { AppScreen, ChoiceSheet, GlassButton, Icon, RangeField, showToast, TextField, ToggleSwitch } from '@/ui'
import SettingsGroup from '../components/SettingsGroup.vue'
import InlineChoice from '../components/settings/InlineChoice.vue'
import SettingsRow from '../components/settings/SettingsRow.vue'

const { t } = useI18n()
const kinds = computed(() => (['system', 'openai', 'minimax'] as const).map((id) => ({ id, label: t(`shell.voice.kinds.${id}`) })))
const earKinds = computed(() => (['system', 'api', 'off'] as const).map((id) => ({ id, label: t(`shell.voice.ears.${id}`) })))
const kind = computed({ get: () => voiceSettings.value.kind as string, set: (v) => { setVoice({ kind: v as VoiceKind }); result.value = undefined } })
const ears = computed({ get: () => voiceSettings.value.ears as string, set: (v) => setVoice({ ears: v as EarKind }) })
const speed = computed({ get: () => voiceSettings.value.speed, set: (v) => setVoice({ speed: v }) })
const words = computed({ get: () => voiceSettings.value.words, set: (v) => setVoice({ words: v }) })
const earModel = computed({ get: () => voiceSettings.value.earModel, set: (v) => setVoice({ earModel: v }) })
/** 識別用 API 時，端點和密鑰和 OpenAI 相容那組共用。 */
const editing = computed(() => (voiceSettings.value.kind === 'system' ? 'openai' : voiceSettings.value.kind))
const api = computed(() => voiceSettings.value.apis[editing.value])
const field = (name: 'endpoint' | 'model') => computed({ get: () => api.value[name], set: (v: string) => setVoiceApi(editing.value, { [name]: v.trim() }) })
const endpoint = field('endpoint')
const model = field('model')
const key = computed({ get: () => voiceKeys.value[editing.value] ?? '', set: (v) => setVoiceKey(editing.value, v) })
const online = computed(() => voiceSettings.value.kind !== 'system')
const sharing = computed(() => ears.value === 'api' && voiceSettings.value.kind !== 'openai')

const voices = ref<VoiceOption[]>([])
const picking = ref(false)
const voice = computed({
  get: () => (voiceSettings.value.kind === 'system' ? voiceSettings.value.systemVoice : api.value.voice),
  set: (id: string) => (voiceSettings.value.kind === 'system' ? setVoice({ systemVoice: id }) : setVoiceApi(editing.value, { voice: id })),
})
const voiceName = computed(() => voices.value.find((v) => v.id === voice.value)?.label ?? (voice.value || t('shell.voice.auto')))
const result = ref<{ ok: boolean; text: string }>()
const reason = (err: unknown): string => t(`common.voice.${err instanceof VoiceError ? err.code : 'data'}`)
async function choose(): Promise<void> {
  try {
    voices.value = await listVoices()
    if (voices.value.length) picking.value = true
    else result.value = { ok: false, text: t('shell.voice.none') }
  } catch (err) { result.value = { ok: false, text: reason(err) } }
}
const TEST = 'settings-test'
const testing = computed(() => speaking.value === TEST)
async function test(): Promise<void> {
  if (testing.value) return hush()
  unlockVoice()
  result.value = undefined
  try { if (await say(t('shell.voice.sample'), { id: TEST })) result.value = { ok: true, text: t('shell.voice.ok') } } catch (err) { result.value = { ok: false, text: reason(err) } }
}
async function clear(): Promise<void> {
  try { await clearClips(); showToast(t('shell.voice.cleared')) } catch { showToast(t('common.error'), 'error') }
}
</script>

<template>
  <AppScreen screen="settings-voice" :title="t('shell.voice.title')" help="shell.voice.help" back-to="/settings">
    <SettingsGroup :title="t('shell.voice.speak')" :note="t(`shell.voice.kindNote.${kind}`)">
      <div class="fields"><InlineChoice v-model="kind" :title="t('shell.voice.speak')" :options="kinds" /></div>
      <div v-if="online" class="fields">
        <TextField v-model="endpoint" :label="t('shell.api.endpoint')" type="url" />
        <TextField v-model="key" :label="t('shell.api.key')" type="password" autocomplete="off" />
        <TextField v-model="model" :label="t('shell.api.model')" />
      </div>
      <SettingsRow icon="user" :title="t('shell.voice.voice')" :value="voiceName" action @action="choose" />
      <div class="fields">
        <RangeField v-model="speed" :label="t('shell.voice.speed')" :min="0.5" :max="2" :step="0.1" unit="×" />
        <GlassButton variant="ghost" size="sm" block :disabled="!voiceReady()" @click="test"><Icon :name="testing ? 'pause' : 'volume'" :size="16" />{{ t(testing ? 'shell.voice.stop' : 'shell.voice.test') }}</GlassButton>
        <p v-if="result" class="res" :data-state="result.ok ? 'ok' : 'error'" role="status">{{ result.text }}</p>
      </div>
    </SettingsGroup>
    <SettingsGroup :title="t('shell.voice.hear')" :note="t(`shell.voice.earNote.${ears}`)">
      <div class="fields">
        <InlineChoice v-model="ears" :title="t('shell.voice.hear')" :options="earKinds" />
        <template v-if="ears === 'api'">
          <TextField v-if="sharing" :model-value="voiceSettings.apis.openai.endpoint" :label="t('shell.api.endpoint')" type="url" @update:model-value="setVoiceApi('openai', { endpoint: $event.trim() })" />
          <TextField v-if="sharing" :model-value="voiceKeys.openai ?? ''" :label="t('shell.api.key')" type="password" autocomplete="off" @update:model-value="setVoiceKey('openai', $event)" />
          <TextField v-model="earModel" :label="t('shell.voice.earModel')" />
        </template>
      </div>
    </SettingsGroup>
    <SettingsGroup :title="t('shell.voice.messages')">
      <SettingsRow icon="chat" :title="t('shell.voice.words')" :hint="t('shell.voice.wordsHint')"><ToggleSwitch v-model="words" :label="t('shell.voice.words')" /></SettingsRow>
      <SettingsRow icon="trash" :title="t('shell.voice.clear')" :hint="t('shell.voice.clearHint')" action @action="clear" />
    </SettingsGroup>
    <ChoiceSheet v-model:open="picking" v-model="voice" :title="t('shell.voice.voice')" :options="voices.map(({ id, label, note }) => ({ id, label, sub: note }))" />
  </AppScreen>
</template>

<style scoped>
@layer components {
  .fields { padding: 8px var(--row-pad) 12px; display: flex; flex-direction: column; gap: 12px; }
  .res { margin: 0; font-size: 12.5px; line-height: 1.5; overflow-wrap: anywhere; }
  .res[data-state='ok'] { color: var(--ok); }
  .res[data-state='error'] { color: var(--danger); }
}
</style>
