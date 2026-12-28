// 執行期的功能註冊表：哪些功能已安裝、哪些開著、依賴是否滿足。
import { reactive, shallowRef } from 'vue'
import { readSetting, writeSetting } from '@/core/storage'
import { registerMessages, LOCALES } from '@/core/i18n'
import type { FeatureManifest } from './types'

export const installed = shallowRef<FeatureManifest[]>([])
const enabledState = reactive<Record<string, boolean>>(readSetting('features.enabled', {}))
const linkState = reactive<Record<string, boolean>>(readSetting('features.links', {}))

export async function installFeatures(list: FeatureManifest[]): Promise<void> {
  installed.value = list
  await Promise.all(list.flatMap((f) => LOCALES.map(async (locale) => {
    const loader = f.locales?.[locale]
    if (!loader) return
    const mod = await loader()
    registerMessages(locale, mod.default, f.id)
  })))
}

/** 開始跑各功能在背後的事。某個功能壞了不影響其他的。 */
export function startBackground(): void {
  for (const f of installed.value) f.background?.().then((m) => m.default()).catch((err) => console.warn('[feature] background failed', f.id, err))
}

export function getFeature(id: string): FeatureManifest | undefined {
  return installed.value.find((f) => f.id === id)
}

export function isEnabled(id: string): boolean {
  const feature = getFeature(id)
  return !!feature && (!!feature.alwaysOn || enabledState[id] !== false)
}

/** 依賴沒開時回傳缺少的功能 id；空陣列代表可以用。 */
export function missingRequirements(id: string): string[] {
  return (getFeature(id)?.requires ?? []).filter((dep) => !isEnabled(dep))
}

export function isUsable(id: string): boolean {
  return isEnabled(id) && missingRequirements(id).length === 0
}

export function setEnabled(id: string, on: boolean): void {
  if (getFeature(id)?.alwaysOn) return
  enabledState[id] = on
  writeSetting('features.enabled', { ...enabledState })
}

export function isLinkOn(featureId: string, linkId: string): boolean {
  const key = `${featureId}/${linkId}`
  const link = getFeature(featureId)?.links?.find((l) => l.id === linkId)
  return linkState[key] ?? link?.defaultOn ?? false
}

export function setLinkOn(featureId: string, linkId: string, on: boolean): void {
  linkState[`${featureId}/${linkId}`] = on
  writeSetting('features.links', { ...linkState })
}
