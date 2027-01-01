// 填伺服器網址、測試連不連得上。連上才會真的換成自己的伺服器；連不上時說得出是哪一步沒做好。
import { ref } from 'vue'
import { useI18n } from '@/core/i18n'
import { askServer } from '../data/sources'
import { cleanServer, isDashboard, settings } from '../data/settings'
import { MusicError } from '../types'

export function useServer() {
  const { t } = useI18n()
  const address = ref(settings.value.server)
  const testing = ref(false)
  const result = ref<{ ok: boolean; text: string }>()
  const fail = (key: string): boolean => {
    result.value = { ok: false, text: t(key) }
    return false
  }
  function why(err: unknown): string {
    const code = err instanceof MusicError ? err.code : 'data'
    // 回的不是資料：Worker 還是剛建立時的範例。連不上：網址打錯或還沒部署。
    return ({ data: 'music.server.noCode', server: 'music.server.noReply' } as Record<string, string>)[code] ?? `music.error.${code}`
  }
  async function connect(): Promise<boolean> {
    if (testing.value) return false
    if (isDashboard(address.value)) return fail('music.server.dashboard')
    const server = cleanServer(address.value)
    if (!server) return fail('music.source.badAddress')
    address.value = server
    testing.value = true
    result.value = undefined
    try {
      // 真的問一首歌，才知道伺服器連不連得到網易雲。
      await askServer('/song/detail', { ids: '186016' }, server)
      settings.value = { ...settings.value, server, source: 'server' }
      result.value = { ok: true, text: t('music.source.ok') }
      return true
    } catch (err) { return fail(why(err)) } finally { testing.value = false }
  }
  async function paste(): Promise<void> {
    try { address.value = (await navigator.clipboard.readText()).trim() } catch { fail('music.server.cantPaste') }
  }
  return { address, testing, result, connect, paste }
}
