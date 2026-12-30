// 提問。設定好 API 就由 AI 照幫助內容回答；沒有 API 或沒回覆時，直接列出相關的幾題。
import { computed, ref } from 'vue'
import { activeProfile, aiReady, AiError, chat } from '@/core/ai'
import { useI18n } from '@/core/i18n'
import { buildMessages, readAnswer, type Turn } from './ask'
import { searchFaq, type Faq } from './topics'

export interface Line extends Turn { id: number; pages?: string[]; related?: Faq[] }
/** 離開這一頁再回來還在；重新整理就清空。 */
const lines = ref<Line[]>([])
const live = ref<string>()
let seq = 0
let running: AbortController | undefined
const add = (line: Omit<Line, 'id'>): void => { lines.value.push({ id: ++seq, ...line }) }

export function useAsk(page: () => string | undefined, problems: () => string[]) {
  const { t } = useI18n()
  const related = (text: string): Faq[] => searchFaq(text, { page: page() })
  const list = (text: string): void => {
    const found = related(text)
    add({ from: 'help', text: t(found.length ? 'shell.help.related' : 'shell.help.none'), related: found })
  }

  async function answer(text: string, before: Turn[]): Promise<void> {
    const profile = activeProfile.value!
    const { contextLength, maxTokens } = profile.params
    const mine = running = new AbortController()
    live.value = ''
    let raw = ''
    try {
      const budget = Math.max(1500, contextLength - maxTokens - 1500)
      raw = await chat(profile, buildMessages({ text, before, page: page(), problems: problems(), budget }), { signal: mine.signal, onText: (full) => { live.value = readAnswer(raw = full).text } })
      add({ from: 'help', ...readAnswer(raw) })
    } catch (err) {
      const partial = readAnswer(raw)
      if (mine.signal.aborted) {
        if (partial.text && running === mine) add({ from: 'help', ...partial })
        return
      }
      const reason = t(`shell.help.check.failure.${err instanceof AiError ? err.kind : 'network'}`)
      add({ from: 'help', text: t('shell.help.failed', { reason }), related: related(text), pages: ['api'] })
    } finally {
      if (running === mine) { running = undefined; live.value = undefined }
    }
  }

  async function ask(raw: string): Promise<void> {
    const text = raw.trim()
    if (!text || running) return
    const before = lines.value.map(({ from, text: said }) => ({ from, text: said }))
    add({ from: 'me', text })
    if (aiReady.value) await answer(text, before)
    else list(text)
  }
  const stop = (): void => running?.abort()
  function clear(): void {
    const old = running
    running = undefined
    old?.abort()
    live.value = undefined
    lines.value = []
  }
  return { lines, live, busy: computed(() => live.value !== undefined), ask, stop, clear }
}
