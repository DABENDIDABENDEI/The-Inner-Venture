// 收集自檢要看的狀況。除了連線測試（使用者按了才做），都不花 API。
import { ref } from 'vue'
import { activeProfile, aiLog, aiReady, freshFailures, testConnection } from '@/core/ai'
import { installed, isEnabled } from '@/core/feature'
import { i18n } from '@/core/i18n'
import { settingSizes, tryWrite } from '@/core/storage'
import { auto, marks, PLACE_IDS } from '../backup/auto/state'
import { formatBytes } from '../backup/backupFile'
import { lastBackup } from '../backup/useBackup'
import { reasonOf, type Connection, type Facts } from './checks'
import { recentErrors } from './errorLog'
import { hasUpdate } from './version'

type Slow = Pick<Facts, 'storage' | 'kept' | 'newer'>
/** 要等的那幾項；沒檢查過之前是空的。 */
const slow = ref<Slow>()
/** 換了配置或改了內容，之前測的就不算。 */
const tested = ref<{ of: string; result: Connection }>()
const profileKey = (): string => JSON.stringify([activeProfile.value?.id, activeProfile.value?.endpoint, activeProfile.value?.model, activeProfile.value?.apiKey])

async function lookAtStorage(): Promise<Facts['storage']> {
  const ok = await tryWrite().then(() => true, () => false)
  const { usage = 0, quota = 0 } = await navigator.storage?.estimate?.().catch(() => ({} as StorageEstimate)) ?? {}
  const bytes = usage + Object.values(settingSizes()).reduce((a, b) => a + b, 0)
  return { ok, used: formatBytes(bytes), quota: quota ? formatBytes(quota) : '', percent: quota ? (bytes / quota) * 100 : null }
}

export async function look(): Promise<void> {
  const [storage, kept, newer] = await Promise.all([lookAtStorage(), navigator.storage?.persisted?.().catch(() => false) ?? false, hasUpdate()])
  slow.value = { storage, kept, newer }
}

export async function testApi(): Promise<void> {
  const profile = activeProfile.value
  if (!profile) return
  const of = profileKey()
  tested.value = { of, result: { state: 'busy' } }
  const result: Connection = await testConnection(profile).then(() => ({ state: 'ok' as const }), (err) => ({ state: 'failed' as const, reason: reasonOf(err) }))
  tested.value = { of, result }
}

/** 啟用中的地方才看；停用的不算數。 */
function backups(): Pick<Facts, 'lastBackup' | 'localBackup' | 'backupProblem'> {
  const using = auto.on ? PLACE_IDS.filter((id) => auto.places[id]) : []
  const broken = using.find((id) => marks[id]?.problem && marks[id]?.problem !== 'offline')
  const { t } = i18n.global
  return {
    lastBackup: Math.max(lastBackup.value, ...using.filter((id) => id !== 'local').map((id) => marks[id]?.at ?? 0)),
    localBackup: using.includes('local') ? marks.local?.at ?? 0 : 0,
    backupProblem: broken && { place: t(`shell.backup.auto.place.${broken}`), reason: t(`shell.backup.auto.problem.${marks[broken]!.problem}`) },
  }
}

/** 還沒檢查完時沒有。 */
export function factsNow(): Facts | undefined {
  if (!slow.value) return undefined
  return {
    ...slow.value, profile: activeProfile.value, ready: aiReady.value,
    connection: tested.value?.of === profileKey() ? tested.value.result : { state: 'untested' },
    okAt: aiLog.okAt, failures: freshFailures(), online: navigator.onLine, ...backups(),
    off: installed.value.filter((f) => !isEnabled(f.id)).map((f) => i18n.global.t(f.name)), errors: recentErrors().length, now: Date.now(),
  }
}
