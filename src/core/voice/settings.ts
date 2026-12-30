// 語音的設定：用哪家、聲音、語速、怎麼聽你說話，和每位角色自己的聲音。密鑰只留在這台裝置（備份會跳過 voice.keys）。
import { readSetting, writeSetting } from '@/core/storage'
import { computed, shallowRef } from 'vue'
import type { PersonVoice, VoiceKind, VoiceSettings } from './types'

const FIRST: VoiceSettings = {
  kind: 'system', speed: 1, systemVoice: '', ears: 'system', earModel: 'whisper-1', words: false,
  apis: { openai: { endpoint: 'https://api.openai.com/v1', model: 'gpt-4o-mini-tts', voice: 'alloy' }, minimax: { endpoint: 'https://api.minimaxi.com/v1', model: 'speech-2.8-turbo', voice: 'female-shaonv' } },
}
type Keys = Partial<Record<VoiceKind, string>>
const saved = readSetting<Partial<VoiceSettings>>('voice.settings', {})
const settings = shallowRef<VoiceSettings>({ ...FIRST, ...saved, apis: { openai: { ...FIRST.apis.openai, ...saved.apis?.openai }, minimax: { ...FIRST.apis.minimax, ...saved.apis?.minimax } } })
const keys = shallowRef<Keys>(readSetting<Keys>('voice.keys', {}))
const people = shallowRef<Record<string, PersonVoice>>(readSetting('voice.people', {}))

export const voiceSettings = computed(() => settings.value)
export const voiceKeys = computed(() => keys.value)
export function setVoice(patch: Partial<VoiceSettings>): void {
  settings.value = { ...settings.value, ...patch }
  writeSetting('voice.settings', settings.value)
}
export const setVoiceApi = (kind: keyof VoiceSettings['apis'], patch: Partial<VoiceSettings['apis']['openai']>): void =>
  setVoice({ apis: { ...settings.value.apis, [kind]: { ...settings.value.apis[kind], ...patch } } })
export function setVoiceKey(kind: VoiceKind, key: string): void {
  keys.value = { ...keys.value, [kind]: key.trim() }
  writeSetting('voice.keys', keys.value)
}
export const voiceOf = (characterId = ''): PersonVoice => people.value[characterId] ?? {}
export function setVoiceOf(characterId: string, patch: PersonVoice): void {
  people.value = { ...people.value, [characterId]: { ...people.value[characterId], ...patch } }
  writeSetting('voice.people', people.value)
}
