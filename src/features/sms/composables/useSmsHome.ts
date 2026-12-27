// 短信首頁狀態：分頁、分組、未讀數、全部已讀、解除拉黑。
import { computed, ref, shallowRef, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { loadRepo, featureRoute } from '@/core/feature'
import { useKept } from '@/ui'
import type { SmsRepo } from '../data/repo'
import type { SmsProfile, SmsThread } from '../types'
import { groupByDay } from '../logic/groupByDay'

export type SmsTab = 'all' | 'unread' | 'blocked'

export function useSmsHome() {
  const route = useRoute()
  const router = useRouter()
  const tab = useKept<SmsTab>('tab', (route.query.tab as SmsTab) || 'all')
  const threads = shallowRef<SmsThread[]>([])
  const profile = shallowRef<SmsProfile>()
  const loading = ref(true)
  const error = ref<unknown>(null)
  const repo = () => loadRepo<SmsRepo>('sms')

  async function load(): Promise<void> {
    loading.value = true
    error.value = null
    try {
      const r = await repo()
      ;[profile.value, threads.value] = await Promise.all([r.getProfile(), r.listThreads()])
    } catch (err) {
      error.value = err
    } finally {
      loading.value = false
    }
  }

  const visible = computed(() => threads.value.filter((t) => !t.blocked))
  const unreadList = computed(() => visible.value.filter((t) => t.unread > 0))
  const blockedList = computed(() => threads.value.filter((t) => t.blocked))
  const unreadTotal = computed(() => unreadList.value.reduce((n, t) => n + t.unread, 0))
  const current = computed(() => (tab.value === 'all' ? visible.value : tab.value === 'unread' ? unreadList.value : blockedList.value))
  const groups = computed(() => groupByDay(current.value, new Date()))

  async function markAll(): Promise<void> {
    await (await repo()).markAllRead()
    await load()
  }
  async function unblock(id: string): Promise<void> {
    await (await repo()).unblock(id)
    await load()
  }
  function open(id: string): void {
    void router.push(featureRoute('sms', 'thread', { id }))
  }

  onMounted(load)
  return { tab, profile, loading, error, reload: load, unreadList, blockedList, unreadTotal, groups, markAll, unblock, open }
}
