// 自檢的畫面狀態：現在每一項的結果、按鈕要去哪裡、複製成文字。
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { activeProfile, aiLog } from '@/core/ai'
import { featureRoute } from '@/core/feature'
import { formatDateTime, useI18n, labeled } from '@/core/i18n'
import { showToast } from '@/ui'
import { useNewProfile } from '../composables/useNewProfile'
import { useRelativeTime } from '../composables/useRelativeTime'
import { judge, type CheckItem } from './checks'
import { recentErrors } from './errorLog'
import { factsNow, look, testApi } from './facts'
import { currentVersion } from './version'

/** 要處理的和值得知道的，一行一件；給 AI 看，也用在複製的文字裡。 */
function useReport(items: () => CheckItem[]) {
  const { t } = useI18n()
  const name = (i: CheckItem): string => t(`shell.help.check.items.${i.id}`)
  const failure = (): string[] => aiLog.failures.slice(-1).map((f) => `API ${f.status ?? ''} ${f.kind} ${f.detail ?? ''}`.trim())
  const errors = (): string[] => recentErrors().slice(-3).map((e) => `${e.page} ${e.text}`)
  /** 還沒測試連線不算狀況。 */
  const problems = (): string[] => [
    ...items().filter((i) => i.id === 'api' || (i.state !== 'ok' && i.id !== 'connection') || i.state === 'bad').map((i) => labeled(name(i), i.text)),
    ...(items().some((i) => i.id === 'requests' && i.state === 'bad') ? failure() : []), ...errors(),
  ]
  const report = (): string => {
    const line = (i: CheckItem): string => `[${t(`shell.help.check.report.${{ bad: 'problem', ok: 'ok', info: 'info', busy: 'info' }[i.state]}`)}] ${labeled(name(i), i.text)}`
    const logs = [...failure(), ...errors()]
    return [
      t('shell.help.check.report.title'), formatDateTime(new Date()), t('shell.help.check.report.version', { v: currentVersion() || '-' }),
      t('shell.help.check.report.device', { ua: navigator.userAgent }), '', ...items().map(line), ...(logs.length ? ['', t('shell.help.check.report.errors'), ...logs] : []),
    ].join('\n')
  }
  return { problems, report }
}

function useGo() {
  const router = useRouter()
  const add = useNewProfile()
  const toApi = (): void => {
    const id = activeProfile.value?.id
    if (id) void router.push({ name: 'settings-api-edit', params: { id } })
    else add()
  }
  return ({ id, go }: CheckItem): void => {
    if (go === 'test' || go === 'retry') return void testApi()
    if (go === 'reload') return location.reload()
    if (go === 'store') return void router.push(featureRoute('store', 'home'))
    if (go === 'backup') return void router.push({ name: 'settings-backup' })
    if (id === 'storage') return void router.push({ name: 'settings-storage' })
    toApi()
  }
}

export function useChecks() {
  const { t } = useI18n()
  const ago = useRelativeTime()
  const busy = ref(false)
  const online = ref(navigator.onLine)
  const items = computed<CheckItem[]>(() => {
    const facts = factsNow()
    return facts ? judge({ ...facts, online: online.value }, { t: (key, args = {}) => t(`shell.help.check.${key}`, args), ago }) : []
  })
  const bad = computed(() => items.value.filter((i) => i.state === 'bad').length)
  async function run(): Promise<void> {
    if (busy.value) return
    busy.value = true
    await look().finally(() => { busy.value = false })
  }
  const signal = (): void => { online.value = navigator.onLine }
  onMounted(() => {
    void run()
    window.addEventListener('online', signal)
    window.addEventListener('offline', signal)
  })
  onBeforeUnmount(() => {
    window.removeEventListener('online', signal)
    window.removeEventListener('offline', signal)
  })
  const { problems, report } = useReport(() => items.value)
  async function copy(): Promise<void> {
    try {
      await navigator.clipboard.writeText(report())
      showToast(t('shell.help.check.copied'))
    } catch { showToast(t('common.error'), 'error') }
  }
  return { items, bad, busy, run, go: useGo(), copy, problems }
}
