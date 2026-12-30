// 自檢的判斷：拿到現在的狀況，說每一項是正常還是需要處理。純函式，收集狀況在 facts.ts。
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
  lastBackup: number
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
const backup: Judge = ({ lastBackup, now }, { t, ago }) => {
  if (!lastBackup) return { state: 'bad', text: t('text.backupNever'), go: 'backup' }
  const time = ago(lastBackup)
  return now - lastBackup > OLD_BACKUP ? { state: 'bad', text: t('text.backupOld', { time }), go: 'backup' } : { state: 'ok', text: t('text.backupOk', { time }) }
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
  apps: ({ off }, { t }) => (off.length ? { state: 'info', text: t('text.appsOff', { list: off.join('、') }), go: 'store' } : { state: 'ok', text: t('text.appsOk') }),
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
