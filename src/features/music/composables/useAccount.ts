// 網易雲帳號：更新歌單、登出。歌單太久沒更新時，打開「我的音樂」會自己更新一次。
import { ref } from 'vue'
import { loadRepo } from '@/core/feature'
import { useI18n } from '@/core/i18n'
import { showToast } from '@/ui'
import { signOut } from '../data/account'
import type { MusicRepo } from '../data/repo'
import { login, usesServer } from '../data/settings'
import { MusicError } from '../types'
import { touchLibrary } from './useFaves'

const repo = (): Promise<MusicRepo> => loadRepo<MusicRepo>('music')
const syncing = ref(false)
const STALE = 30 * 60_000
let syncedAt = 0

export function useAccount() {
  const { t } = useI18n()
  const reason = (err: unknown): string => t(`music.error.${err instanceof MusicError ? err.code : 'data'}`)

  async function sync(quiet = false): Promise<void> {
    if (syncing.value || !login.value || !usesServer.value) return
    syncing.value = true
    try {
      await (await repo()).syncAccount()
      syncedAt = Date.now()
      touchLibrary()
      if (!quiet) showToast(t('music.library.synced'))
    } catch (err) {
      console.warn('[music] sync failed', err)
      if (!quiet || (err instanceof MusicError && err.code === 'login')) showToast(reason(err), 'error')
    } finally { syncing.value = false }
  }
  const syncIfOld = (): void => { if (Date.now() - syncedAt > STALE) void sync(true) }
  async function leave(): Promise<void> {
    await signOut()
    await (await repo()).forgetAccount()
    syncedAt = 0
    touchLibrary()
  }
  return { login, usesServer, syncing, sync, syncIfOld, leave, reason }
}
