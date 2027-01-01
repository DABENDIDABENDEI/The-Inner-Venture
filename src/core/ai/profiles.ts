// API 配置存在這台裝置（localStorage 的 api.profiles）。改了就存。
import { computed, reactive, ref, watch } from 'vue'
import { readSetting, writeSetting } from '../storage'
import { DEFAULT_PARAMS, type ApiProfile } from './types'
import { providerInfo } from './providers'

const saved = readSetting<ApiProfile[]>('api.profiles', [])
/** 舊的配置只有一個模型。 */
const listed = (p: ApiProfile): string[] => [...new Set([...(p.models ?? []), p.model].map((m) => m?.trim()).filter(Boolean))]
export const profiles = reactive<ApiProfile[]>(saved.map((p) => ({ ...p, models: listed(p), params: { ...DEFAULT_PARAMS, ...p.params } })))
export const activeId = ref<string>(readSetting('api.active', ''))
watch(profiles, (v) => writeSetting('api.profiles', v), { deep: true })
watch(activeId, (v) => writeSetting('api.active', v))
/** 備用的那組，給回覆建議這種輔助功能用。空的就是沒設。 */
export const backupId = ref<string>(readSetting('api.backup', ''))
watch(backupId, (v) => writeSetting('api.backup', v))

/** 目前用的配置；沒選過或選的被刪了就用第一組。 */
export const activeProfile = computed<ApiProfile | undefined>(() => profiles.find((p) => p.id === activeId.value) ?? profiles[0])

/** 可以真的送出：有端點和模型；自訂端點（例如自己架的）可以沒有密鑰。 */
export const isReady = (p?: ApiProfile): boolean => !!p && !!p.endpoint.trim() && !!p.model.trim() && (!!p.apiKey.trim() || p.provider === 'custom')
export const aiReady = computed<boolean>(() => isReady(activeProfile.value))
export const backupProfile = computed<ApiProfile | undefined>(() => profiles.find((p) => p.id === backupId.value))
export const backupReady = computed<boolean>(() => isReady(backupProfile.value))
/** 備用的還沒設定好時用主要的。 */
export const profileFor = (which: 'main' | 'backup'): ApiProfile | undefined => (which === 'backup' && backupReady.value ? backupProfile.value : activeProfile.value)

const newId = (): string => `p${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`

export function getProfile(id: string): ApiProfile | undefined {
  return profiles.find((p) => p.id === id)
}

export function setActiveProfile(id: string): void {
  activeId.value = id
}

/** 新的一組，預設 OpenAI。第一組會直接變成目前用的。 */
export function createProfile(name: string): ApiProfile {
  const info = providerInfo('openai')
  const p: ApiProfile = { id: newId(), name, provider: info.id, endpoint: info.endpoint, apiKey: '', model: info.models[0] ?? '', models: info.models.slice(0, 1), params: { ...DEFAULT_PARAMS } }
  profiles.push(p)
  if (profiles.length === 1) activeId.value = p.id
  return profiles[profiles.length - 1]
}

export function duplicateProfile(id: string, name: string): ApiProfile | undefined {
  const src = getProfile(id)
  if (!src) return undefined
  const copy: ApiProfile = { ...JSON.parse(JSON.stringify(src)) as ApiProfile, id: newId(), name }
  profiles.splice(profiles.indexOf(src) + 1, 0, copy)
  return getProfile(copy.id)
}

/** 換成這個模型；不在常用裡就加進去。 */
export function setModel(id: string, model: string): void {
  const p = getProfile(id)
  if (!p) return
  p.model = model.trim()
  p.models = listed(p)
}

/** 換掉整份常用清單。現在用的被拿掉了，就用剩下的第一個。 */
export function setModels(id: string, models: string[]): void {
  const p = getProfile(id)
  if (!p) return
  p.models = [...new Set(models.map((m) => m.trim()).filter(Boolean))]
  if (!p.models.includes(p.model)) p.model = p.models[0] ?? ''
}

export function removeProfile(id: string): void {
  const i = profiles.findIndex((p) => p.id === id)
  if (i >= 0) profiles.splice(i, 1)
  if (backupId.value === id) backupId.value = ''
  if (activeId.value === id) activeId.value = profiles[0]?.id ?? ''
}
