// 自檢的判斷：拿到現在的狀況，說每一項是正常還是需要處理。純函式，收集狀況在 facts.ts。
import { joined } from '@/core/i18n'
import type { AiError, AiFailure, ApiProfile } from '@/core/ai'

export type CheckId = 'api' | 'connection' | 'requests' | 'params' | 'network' | 'storage' | 'keep' | 'backup' | 'version' | 'apps' | 'errors'
/** info：沒有壞，但值得知道。 */
export type CheckState = 'ok' | 'info' | 'bad' | 'busy'
export type CheckGo = 'setup' | 'test' | 'retry' | 'manage' | 'backup' | 'reload' | 'store'
export interface CheckItem { id: CheckId; state: CheckState; text: string; go?: CheckGo }

export type Reason = AiError['kind']
export type Connection = { state: 'untested' | 'busy' | 'ok' } | { state: 'failed'; reason: Reason }
export interface Facts {
  profile?: Pick<ApiProfile, 'name' | 'model' | 'params'>
  ready: boolean
  connection: Connection
  okAt?: number
  failures: AiFailure[]
  online: boolean
  storage: { ok: boolean; used: string; quota: string; percent: number | null }
  kept: boolean
  /** 上次備份到這台裝置以外的時間（下載、資料夾、GitHub）。 */
  lastBackup: number
  /** 上次在這台裝置上自動備份的時間。 */
  localBackup: number
  /** 自動備份出的問題，已經是一句話。 */
  backupProblem?: { place: string; reason: string }
  newer?: boolean
  off: string[]
  errors: number
  now: number
}
export interface Words { t: (key: string, args?: Record<string, unknown>) => string; ago: (at: number) => string }

const OLD_BACKUP = 14 * 86_400_000
const SHORT_REPLY = 500
const SHORT_CONTEXT = 6000
const FULL = 85

type Judge = (f: Facts, w: Words) => Omit<CheckItem, 'id'>
const failure = (reason: Reason, { t }: Words): string => t(`failure.${reason}`)

const api: Judge = ({ profile, ready }, { t }) => {
  if (!profile) return { state: 'bad', text: t('text.apiNone'), go: 'setup' }
  if (!ready) return { state: 'bad', text: t('text.apiHalf', { name: profile.name }), go: 'setup' }
  return { state: 'ok', text: t('text.apiOk', { name: profile.name, model: profile.model }) }
}
const connection: Judge = ({ ready, connection: c }, w) => {
  if (!ready) return { state: 'info', text: w.t('text.connNone') }
  if (c.state === 'busy') return { state: 'busy', text: w.t('text.connBusy') }
  if (c.state === 'ok') return { state: 'ok', text: w.t('text.connOk'), go: 'retry' }
  if (c.state === 'failed') return { state: 'bad', text: w.t('text.connFail', { reason: failure(c.reason, w) }), go: 'retry' }
  return { state: 'info', text: w.t('text.connUntested'), go: 'test' }
}
const requests: Judge = ({ failures, okAt }, w) => {
  const last = failures.at(-1)
  if (last) return { state: 'bad', text: w.t('text.reqFail', { n: failures.length, reason: failure(last.kind, w), time: w.ago(last.at) }), go: 'manage' }
  return { state: 'ok', text: okAt ? w.t('text.reqOk', { time: w.ago(okAt) }) : w.t('text.reqNone') }
}
const params: Judge = ({ profile }, { t }) => {
  const { maxTokens = Infinity, contextLength = Infinity } = profile?.params ?? {}
  if (contextLength - maxTokens < 1000) return { state: 'bad', text: t('text.paramsBad'), go: 'manage' }
  if (maxTokens < SHORT_REPLY) return { state: 'bad', text: t('text.paramsShort', { n: maxTokens }), go: 'manage' }
  if (contextLength < SHORT_CONTEXT) return { state: 'bad', text: t('text.paramsTight', { n: contextLength }), go: 'manage' }
  return { state: 'ok', text: t('text.paramsOk') }
}
const storage: Judge = ({ storage: { ok, used, quota, percent } }, { t }) => {
  if (!ok) return { state: 'bad', text: t('text.storeBad') }
  if ((percent ?? 0) > FULL) return { state: 'bad', text: t('text.storeTight', { used, quota }), go: 'manage' }
  return { state: 'ok', text: quota ? t('text.storeOf', { used, quota }) : t('text.storeOk', { used }) }
}
const backup: Judge = ({ lastBackup, localBackup, backupProblem, now }, { t, ago }) => {
  if (backupProblem) return { state: 'bad', text: t('text.backupFail', backupProblem), go: 'backup' }
  if (lastBackup && now - lastBackup <= OLD_BACKUP) return { state: 'ok', text: t('text.backupOk', { time: ago(lastBackup) }) }
  // 只存在這台裝置上的，手機壞了或清掉瀏覽器就沒了。
  if (localBackup) return { state: 'info', text: t('text.backupLocal', { time: ago(localBackup) }), go: 'backup' }
  return { state: 'bad', text: lastBackup ? t('text.backupOld', { time: ago(lastBackup) }) : t('text.backupNever'), go: 'backup' }
}
const version: Judge = ({ newer }, { t }) => {
  if (newer === undefined) return { state: 'info', text: t('text.versionUnknown') }
  return newer ? { state: 'bad', text: t('text.versionNew'), go: 'reload' } : { state: 'ok', text: t('text.versionOk') }
}

const JUDGES: Record<CheckId, Judge> = {
  api, connection, requests, params,
  network: ({ online }, { t }) => (online ? { state: 'ok', text: t('text.netOk') } : { state: 'bad', text: t('text.netOff') }),
  storage,
  keep: ({ kept }, { t }) => (kept ? { state: 'ok', text: t('text.keepOk') } : { state: 'info', text: t('text.keepNo') }),
  backup, version,
  apps: ({ off }, { t }) => (off.length ? { state: 'info', text: t('text.appsOff', { list: joined(off) }), go: 'store' } : { state: 'ok', text: t('text.appsOk') }),
  errors: ({ errors }, { t }) => (errors ? { state: 'info', text: t('text.errorsSome', { n: errors }) } : { state: 'ok', text: t('text.errorsOk') }),
}

export const CHECK_IDS = Object.keys(JUDGES) as CheckId[]
export const judge = (facts: Facts, words: Words): CheckItem[] => CHECK_IDS.map((id) => ({ id, ...JUDGES[id](facts, words) }))

/** 測試連線失敗時，錯誤是「HTTP 401：…」或瀏覽器連不上。 */
export function reasonOf(err: unknown): Reason {
  const status = Number(/HTTP (\d+)/.exec(err instanceof Error ? err.message : '')?.[1])
  if (!status) return 'network'
  if (status === 401 || status === 403) return 'auth'
  return status === 429 ? 'rate' : 'http'
}
