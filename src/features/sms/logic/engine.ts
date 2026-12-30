// 收短信。放在畫面外面，所以離開那段短信也收得到；沒在看時加未讀並提醒。
import { reactive, ref } from 'vue'
import { AiError } from '@/core/ai'
import { loadRepo } from '@/core/feature'
import { i18n } from '@/core/i18n'
import { lastTurn } from '@/core/talk'
import { showToast } from '@/ui'
import type { SmsRepo } from '../data/repo'
import type { SmsMessage } from '../types'
import { clip, write, type Why } from './voice'

export type Failure = AiError['kind']
/** 正在等的短信。asked：是你在等的（回覆、重新生成），畫面上才顯示。replacing：重新生成時先藏起來的舊短信。 */
export const live = reactive<Record<string, { asked: boolean; replacing: string[] }>>({})
export const failures = reactive<Record<string, Failure>>({})
/** 現在開著的那段短信。 */
export const viewing = ref('')
const jobs = new Map<string, AbortController>()
/** 提醒上最多幾個字。 */
const PEEK = 40
export const smsRepo = (): Promise<SmsRepo> => loadRepo<SmsRepo>('sms')

/** 收到幾則短信。quiet：不跳提醒。 */
export async function receive(id: string, texts: string[], { replace, alone, quiet = false, did }: { replace?: string[]; alone?: boolean; quiet?: boolean; did?: string[] } = {}): Promise<void> {
  const away = viewing.value !== id
  const { name, blockedAt } = await (await smsRepo()).add(id, texts.map((text, i) => ({ from: 'them', text, ...(i === texts.length - 1 ? { did } : {}) })), { replace, away, alone })
  if (away && !quiet && !blockedAt) showToast(i18n.global.t('sms.received', { name, text: clip(texts[0].split('\n')[0], PEEK) }))
}
/** 最近一次發來的那幾則，用來重新回覆。拉黑時的那行不算。 */
export const latest = (messages: SmsMessage[]): string[] => lastTurn(messages).map((m) => m.id)

/** 讓角色發短信，回傳有沒有收到。again：換掉上一次發來的，成功後才拿掉舊的。你在等的才會顯示失敗。 */
export async function ask(id: string, why: Why = 'reply', again = false): Promise<boolean> {
  cancel(id)
  const job = new AbortController()
  jobs.set(id, job)
  delete failures[id]
  const asked = why === 'reply' || again
  live[id] = { asked, replacing: [] }
  const current = (): boolean => jobs.get(id) === job
  try {
    const found = await (await smsRepo()).getThread(id)
    if (!found || !current()) return false
    const replace = again ? latest(found.messages) : []
    live[id].replacing = replace
    const { texts, act } = await write({ ...found, messages: found.messages.filter((m) => !replace.includes(m.id)) }, why, job.signal)
    if (!current()) return false
    await receive(id, texts, { replace, alone: !asked, did: await act() })
    return true
  } catch (err) {
    if (!current()) return false
    console.warn('[sms] reply failed', err)
    if (asked) failures[id] = err instanceof AiError ? err.kind : 'http'
    return false
  } finally {
    if (current()) {
      jobs.delete(id)
      delete live[id]
    }
  }
}

/** 不等了：你又傳了一則、拉黑了，或刪掉了。 */
export function cancel(id: string): void {
  const job = jobs.get(id)
  jobs.delete(id)
  delete live[id]
  job?.abort()
}
