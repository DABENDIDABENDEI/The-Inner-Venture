// 介面語言和提示詞的語言不一樣時（提示詞只有中文），交代 AI 用介面的語言回答。中文介面不用交代，提示詞裡已經寫了。
import { i18n } from '@/core/i18n'

/** 加在第一段系統內容的最後；沒有系統內容就自己成一段。 */
export function withLanguage<T extends { role: string; content: string }>(messages: T[]): T[] {
  const note = i18n.global.t('prompt.language')
  if (!note) return messages
  const at = messages.findIndex((m) => m.role === 'system')
  return at < 0 ? [{ role: 'system', content: note } as T, ...messages] : messages.map((m, i) => (i === at ? { ...m, content: `${m.content}\n\n${note}` } : m))
}
