// 短信首頁狀態：分頁、分組、未讀數、全部已讀、解除拉黑。
import { computed, onUnmounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { on } from '@/core/events'
import { featureRoute, useRepoQuery } from '@/core/feature'
import { useI18n } from '@/core/i18n'
import { showToast, useKept } from '@/ui'
import type { SmsRepo } from '../data/repo'
import { cancel, smsRepo } from '../logic/engine'
import { groupByDay } from '../logic/groupByDay'
import { chooseMe, chosenMe, faceOfMe } from '../logic/me'

export type SmsTab = 'all' | 'unread' | 'blocked'

export function useSmsHome() {
  const { t } = useI18n()
  const route = useRoute()
  const router = useRouter()
  const tab = useKept<SmsTab>('tab', (route.query.tab as SmsTab) || 'all')
  const { data, loading, error, reload, refresh } = useRepoQuery('sms', async (r: SmsRepo) => {
    const [me, own, threads] = await Promise.all([faceOfMe(), chosenMe(), r.listThreads()])
    return { me, own: !!own, threads }
  })
  onUnmounted(on('sms:changed', () => { void refresh() }))

  const all = computed(() => data.value?.threads ?? [])
  const visible = computed(() => all.value.filter((x) => !x.blockedAt && x.last))
  const unreadList = computed(() => visible.value.filter((x) => x.unread > 0))
  /** 照拉黑的時間排，不是照最後一則。 */
  const blockedList = computed(() => all.value.flatMap((x) => (x.blockedAt ? [{ ...x, at: x.blockedAt }] : [])))
  const unreadTotal = computed(() => unreadList.value.reduce((n, x) => n + x.unread, 0))
  const current = computed(() => (tab.value === 'all' ? visible.value : tab.value === 'unread' ? unreadList.value : blockedList.value))
  const groups = computed(() => groupByDay(current.value, new Date()))

  async function run(change: (r: SmsRepo) => Promise<unknown>): Promise<void> {
    try { await change(await smsRepo()) } catch { showToast(t('common.error'), 'error') }
  }
  const markAll = (): Promise<void> => run((r) => r.markAllRead())
  function unblock(id: string): Promise<void> {
    cancel(id)
    return run((r) => r.setBlocked(id, false))
  }
  const open = (id: string): void => { void router.push(featureRoute('sms', 'thread', { id })) }
  const me = computed(() => data.value?.me)
  /** 在這裡自己選過身分。 */
  const own = computed(() => !!data.value?.own)
  /** 空的是恢復成跟著各段對話。 */
  async function become(id: string): Promise<void> {
    chooseMe(id)
    await refresh()
    showToast(id ? t('sms.me.now', { name: me.value?.name ?? '' }) : t('sms.me.followed'))
  }
  return { tab, me, own, become, all, loading, error, reload, unreadList, blockedList, unreadTotal, groups, markAll, unblock, open }
}
