// 假資料模式：打開時整個 App 用假資料。目前還沒有真的資料介面，所以預設開著。
import { ref } from 'vue'
import { readSetting, writeSetting } from '@/core/storage'
import { getFeature } from './registry'

export const mockMode = ref<boolean>(readSetting('dev.mockMode', true))

export function setMockMode(on: boolean): void {
  mockMode.value = on
  writeSetting('dev.mockMode', on)
}

const cache = new Map<string, unknown>()

/** 取得某個功能的資料介面；真的版本還沒寫時退回假資料。 */
/** 資料的程式是用到才下載的，網路斷了一下就再試一次。 */
async function fetchMod(load: () => Promise<unknown>): Promise<unknown> {
  try { return await load() } catch {
    await new Promise((done) => { setTimeout(done, 800) })
    return load()
  }
}

export async function loadRepo<T>(featureId: string): Promise<T> {
  const data = getFeature(featureId)?.data
  if (!data) throw new Error(`[feature] ${featureId} 沒有宣告 data`)
  const useReal = !mockMode.value && !!data.real
  const key = `${featureId}:${useReal ? 'real' : 'mock'}`
  if (!cache.has(key)) {
    const mod = (await fetchMod(useReal ? data.real! : data.mock)) as { default: T }
    cache.set(key, mod.default)
  }
  return cache.get(key) as T
}
