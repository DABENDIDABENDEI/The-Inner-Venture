<script setup lang="ts">
// 這位角色的聲音、語速、音調，和他約好要打來的電話。聲音照角色存，每段對話、群聊都一樣。
import { computed, ref, shallowRef, watch } from 'vue'
import { useI18n } from '@/core/i18n'
import { hush, listVoices, say, setVoiceOf, speaking, unlockVoice, VoiceError, voiceOf, voiceSettings, type VoiceOption } from '@/core/voice'
import { BottomSheet, GlassButton, Icon, RangeField, showToast } from '@/ui'
import { dropLater, laterCalls, lineOf, type Later } from '../logic/call/later'

const open = defineModel<boolean>('open', { required: true })
const props = defineProps<{ chatId: string; characterId: string }>()
const { t } = useI18n()
const voices = shallowRef<VoiceOption[]>()
const plans = shallowRef<Later[]>([])
const own = computed(() => voiceOf(props.characterId))
const kind = computed(() => voiceSettings.value.kind)
const chosen = computed(() => own.value.voices?.[kind.value] ?? '')
const speed = computed({ get: () => own.value.speed ?? voiceSettings.value.speed, set: (v) => setVoiceOf(props.characterId, { speed: v }) })
const pitch = computed({ get: () => own.value.pitch ?? 0, set: (v) => setVoiceOf(props.characterId, { pitch: v }) })
const list = computed(() => [{ id: '', label: t('chat.voice.follow') }, ...voices.value ?? []])
const TEST = 'voice-test'
const testing = computed(() => speaking.value === TEST)
const failed = ref('')

watch(open, async (on) => {
  if (!on) return void (testing.value && hush())
  plans.value = laterCalls(props.chatId)
  failed.value = ''
  try { voices.value = await listVoices() } catch (err) {
    voices.value = []
    failed.value = t(`common.voice.${err instanceof VoiceError ? err.code : 'data'}`)
  }
}, { immediate: true })
const pick = (id: string): void => setVoiceOf(props.characterId, { voices: { ...own.value.voices, [kind.value]: id } })
async function test(): Promise<void> {
  if (testing.value) return hush()
  unlockVoice()
  try { await say(t('chat.voice.testText'), { who: props.characterId, id: TEST }) } catch (err) { showToast(t(`common.voice.${err instanceof VoiceError ? err.code : 'play'}`), 'error') }
}
function drop(id: string): void {
  dropLater(id)
  plans.value = laterCalls(props.chatId)
}
</script>

<template>
  <BottomSheet v-model:open="open" :title="t('chat.voice.sheet')">
    <div class="sheet" data-set="voice">
      <div class="head"><h3>{{ t('chat.voice.own') }}</h3><RouterLink to="/settings/voice">{{ t('chat.voice.service') }}<Icon name="forward" :size="14" /></RouterLink></div>
      <p v-if="!voices">{{ t('chat.voice.loading') }}</p>
      <p v-else-if="failed || !voices.length" role="alert">{{ failed || t('chat.voice.none') }}</p>
      <div v-if="voices?.length" class="voices" role="radiogroup" :aria-label="t('chat.voice.own')">
        <button v-for="v in list" :key="v.id" type="button" role="radio" :aria-checked="chosen === v.id" :data-voice-id="v.id" @click="pick(v.id)">
          <span>{{ v.label }}</span><small v-if="'note' in v && v.note">{{ v.note }}</small>
        </button>
      </div>
      <RangeField v-model="speed" :label="t('chat.voice.speed')" :min="0.5" :max="2" :step="0.1" unit="×" />
      <RangeField v-if="kind !== 'openai'" v-model="pitch" :label="t('chat.voice.pitch')" :min="-12" :max="12" />
      <GlassButton variant="ghost" size="sm" block @click="test"><Icon :name="testing ? 'pause' : 'volume'" :size="17" />{{ t(testing ? 'chat.voice.stopTest' : 'chat.voice.test') }}</GlassButton>
      <h3>{{ t('chat.call.plans') }}</h3>
      <p v-if="!plans.length">{{ t('chat.call.noPlans') }}</p>
      <template v-else>
        <div v-for="x in plans" :key="x.id" class="plan"><Icon name="clock" :size="17" /><span>{{ lineOf(x) }}</span><button type="button" :aria-label="t('chat.call.dropPlan', { text: lineOf(x) })" @click="drop(x.id)"><Icon name="close" :size="16" /></button></div>
        <p>{{ t('chat.call.planHint') }}</p>
      </template>
    </div>
  </BottomSheet>
</template>

<style scoped>
@layer features {
  .sheet { display: grid; gap: 14px; padding-bottom: 8px; }
  .head { display: flex; align-items: center; justify-content: space-between; }
  h3 { margin: 6px 0 0; font-size: 15px; font-weight: 600; }
  .head a { min-height: 44px; display: flex; align-items: center; gap: 4px; color: var(--accent); font-size: 14px; text-decoration: none; }
  p { margin: 0; font-size: 13px; line-height: 1.6; color: var(--text-soft); }
  .voices { max-height: 232px; overflow-y: auto; overscroll-behavior: contain; display: grid; grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)); gap: 8px; }
  .voices button { min-height: 48px; padding: 7px 13px; display: grid; align-content: center; text-align: start; font-size: 14px; line-height: 1.35; border: 1px solid var(--ghost-border); border-radius: 15px; background: var(--ghost-bg); overflow-wrap: anywhere; }
  .voices button[aria-checked='true'] { border-color: transparent; background: var(--pill-bg); color: var(--pill-text); }
  small { font-size: 12px; opacity: 0.7; }
  .plan { min-height: 48px; display: flex; align-items: center; gap: 10px; padding-left: 13px; border-radius: 15px; background: var(--ghost-bg); font-size: 14px; }
  .plan span { flex: 1; min-width: 0; padding: 8px 0; overflow-wrap: anywhere; }
  .plan button { width: 44px; height: 44px; display: grid; place-items: center; color: var(--text-soft); }
  .plan svg { flex: none; }
}
</style>
