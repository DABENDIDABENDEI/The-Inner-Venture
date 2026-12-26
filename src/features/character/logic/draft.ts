// 請 AI 寫角色卡：給一個想法，回來一份各欄位的內容。只填進表單，要不要保存由使用者決定。
import { i18n } from '@/core/i18n'
import { askOnce } from '@/core/prompt'
import { wording } from '@/core/wording'
import type { CardInput } from '../types'

const KEYS = ['name', 'tagline', 'tags', 'description', 'personality', 'scenario', 'greeting', 'greetings', 'examples'] as const
export type Draft = Partial<Pick<CardInput, typeof KEYS[number]>>

/** 從回覆裡找出 JSON，只收認得的欄位。模型常在前後多說兩句或包在程式碼框裡。 */
export function parseDraft(raw: string): Draft {
  const start = raw.indexOf('{')
  const end = raw.lastIndexOf('}')
  if (start < 0 || end < start) throw new Error('No JSON in reply')
  const data = JSON.parse(raw.slice(start, end + 1)) as Record<string, unknown>
  const out: Record<string, unknown> = {}
  for (const key of KEYS) {
    const v = data[key]
    if (key === 'tags' || key === 'greetings') {
      if (Array.isArray(v)) out[key] = v.filter((x) => typeof x === 'string' && x.trim()).map((x: string) => x.trim())
    } else if (typeof v === 'string' && v.trim()) out[key] = v.trim()
  }
  if (!Object.keys(out).length) throw new Error('Empty draft')
  return out as Draft
}

const blank = (v: unknown): boolean => (Array.isArray(v) ? !v.length : !String(v ?? '').trim())

/** onlyBlank：只補還空著的欄位，寫好的不動。 */
export function mergeDraft<T extends CardInput>(card: T, draft: Draft, onlyBlank: boolean): Draft {
  return Object.fromEntries(Object.entries(draft).filter(([k]) => !onlyBlank || blank(card[k as keyof T]))) as Draft
}

export async function writeDraft(card: CardInput, idea: string, onlyBlank: boolean): Promise<Draft> {
  const t = (key: string): string => i18n.global.t(`character.draft.${key}`)
  const now = Object.fromEntries(KEYS.filter((k) => !blank(card[k])).map((k) => [k, card[k]]))
  const content = [
    `${t('idea')}${idea.trim() || t('noIdea')}`,
    Object.keys(now).length ? `${t('current')}\n${JSON.stringify(now, null, 2)}` : '',
    t(onlyBlank ? 'fillTask' : 'rewriteTask'),
  ].filter(Boolean).join('\n\n')
  return mergeDraft(card, parseDraft(await askOnce(`${wording('character.draft.system')}\n\n${t('format')}`, content)), onlyBlank)
}
