// 最近的 AI 請求：上次成功的時間和失敗的原因，給「自檢」看。不記聊天內容，密鑰會遮掉。
import { reactive, watch } from 'vue'
import { readSetting, writeSetting } from '../storage'
import { AiError, type ApiProfile } from './types'

export interface AiFailure { at: number; kind: AiError['kind']; status?: number; detail?: string; model?: string }
export interface AiLog { okAt?: number; failures: AiFailure[] }

const KEEP = 5
const DETAIL = 160
export const aiLog = reactive<AiLog>({ failures: [], ...readSetting<Partial<AiLog>>('api.log', {}) })
watch(aiLog, (v) => writeSetting('api.log', v), { deep: true })

/** 有些 API 會在錯誤訊息裡把密鑰原樣寫回來。 */
export function hideKey(text: string, key = ''): string {
  const plain = key.length > 5 ? text.split(key).join('***') : text
  return plain.replace(/\b(sk|key|AIza)[-_\w]{8,}/g, '$1***')
}

export function noteOk(): void { aiLog.okAt = Date.now() }
export function noteFailure(err: unknown, { apiKey, model }: Pick<ApiProfile, 'apiKey' | 'model'>): void {
  if (!(err instanceof AiError)) return
  const detail = hideKey(err.detail, apiKey).slice(0, DETAIL) || undefined
  aiLog.failures = [...aiLog.failures, { at: Date.now(), kind: err.kind, status: err.status, detail, model }].slice(-KEEP)
}
/** 最近一次失敗是什麼原因，給畫面顯示：狀態碼和 API 說的話。 */
export function failureLine({ failures }: AiLog = aiLog): string {
  const last = failures.at(-1)
  if (!last) return ''
  // 瀏覽器的「Failed to fetch」看不出什麼，畫面已經寫了「連線失敗」。
  const said = last.kind === 'network' ? '' : last.detail ?? ''
  return [last.status, last.model, said].filter(Boolean).join(' · ')
}
/** 上次成功以後失敗了幾次。 */
export const freshFailures = ({ okAt = 0, failures }: AiLog = aiLog): AiFailure[] => failures.filter((f) => f.at > okAt)
