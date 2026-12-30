// 最近的 AI 請求：上次成功的時間和失敗的原因，給「自檢」看。不記聊天內容，密鑰會遮掉。
import { reactive, watch } from 'vue'
import { readSetting, writeSetting } from '../storage'
import { AiError, type ApiProfile } from './types'

export interface AiFailure { at: number; kind: AiError['kind']; status?: number; detail?: string }
export interface AiLog { okAt?: number; failures: AiFailure[] }

const KEEP = 5
const DETAIL = 120
export const aiLog = reactive<AiLog>({ failures: [], ...readSetting<Partial<AiLog>>('api.log', {}) })
watch(aiLog, (v) => writeSetting('api.log', v), { deep: true })

/** 有些 API 會在錯誤訊息裡把密鑰原樣寫回來。 */
export function hideKey(text: string, key = ''): string {
  const plain = key.length > 5 ? text.split(key).join('***') : text
  return plain.replace(/\b(sk|key|AIza)[-_\w]{8,}/g, '$1***')
}

export function noteOk(): void { aiLog.okAt = Date.now() }
export function noteFailure(err: unknown, { apiKey }: Pick<ApiProfile, 'apiKey'>): void {
  if (!(err instanceof AiError)) return
  const detail = hideKey(err.detail, apiKey).slice(0, DETAIL) || undefined
  aiLog.failures = [...aiLog.failures, { at: Date.now(), kind: err.kind, status: err.status, detail }].slice(-KEEP)
}
/** 上次成功以後失敗了幾次。 */
export const freshFailures = ({ okAt = 0, failures }: AiLog = aiLog): AiFailure[] => failures.filter((f) => f.at > okAt)
