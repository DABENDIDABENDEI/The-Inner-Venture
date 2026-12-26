// 聊天和其他功能的關聯：從每個開著的功能的 manifest `chat` 收集「他知道的」「可以分享的」「他能做的」。
import { installed, isUsable, type ChatExtension, type ChatLinkContext, type FeatureManifest } from '@/core/feature'
import { i18n } from '@/core/i18n'
import { wording } from '@/core/wording'

const t = (key: string): string => i18n.global.t(key)

/** 每段對話自己的開關；沒記的照功能預設。 */
export type LinkChoices = Record<string, boolean>
export interface ChatLink { key: string; kind: 'knows' | 'actions'; app: string; icon: string; label: string; short: string; on: boolean }
type Usable = { feature: FeatureManifest; chat: ChatExtension }

const usable = (): Usable[] => installed.value.flatMap((feature) => (feature.chat && isUsable(feature.id) ? [{ feature, chat: feature.chat }] : []))
const isOn = (choices: LinkChoices, key: string, fallback: boolean): boolean => choices[key] ?? fallback

/** 聊天設定裡列出來的開關。 */
export function chatLinks(choices: LinkChoices = {}): ChatLink[] {
  return usable().flatMap(({ feature: f, chat }) => {
    const app = t(f.name)
    return [
      ...(chat.knows ?? []).map((k) => ({ app, icon: k.icon, key: `${f.id}/${k.id}`, kind: 'knows' as const, label: t(k.label), short: t(k.short), on: isOn(choices, `${f.id}/${k.id}`, k.defaultOn) })),
      ...(chat.actions ?? []).map((a) => ({ app, icon: a.icon, key: `${f.id}/${a.tag}`, kind: 'actions' as const, label: t(a.label), short: t(a.short), on: isOn(choices, `${f.id}/${a.tag}`, a.defaultOn) })),
    ]
  })
}

/** 開著的「近況」。某個功能讀不到資料時跳過，不影響聊天。 */
export async function lifeText(ctx: ChatLinkContext, choices: LinkChoices = {}): Promise<string> {
  const on = usable().flatMap(({ feature: f, chat }) => (chat.knows ?? []).filter((k) => isOn(choices, `${f.id}/${k.id}`, k.defaultOn)))
  const parts = await Promise.all(on.map((k) => k.build(ctx).catch((err) => { console.warn('[links] knows failed', k.id, err); return '' })))
  return parts.map((p) => p.trim()).filter(Boolean).join('\n')
}

export function shareSources() {
  return usable().flatMap(({ feature: f, chat }) => (chat.shares ?? []).map((s) => ({ ...s, key: `${f.id}/${s.id}`, label: t(s.label) })))
}

/** 要替角色做事，所以只有綁了角色卡的對話才有。 */
function openActions(ctx: ChatLinkContext, choices: LinkChoices) {
  if (!ctx.characterId) return []
  return usable().flatMap(({ feature: f, chat }) => (chat.actions ?? []).filter((a) => isOn(choices, `${f.id}/${a.tag}`, a.defaultOn)))
}

export function abilityText(ctx: ChatLinkContext, choices: LinkChoices = {}): string {
  const list = openActions(ctx, choices)
  if (!list.length) return ''
  return [wording('prompt.abilities', { user: ctx.userName }), ...list.map((a) => `<${a.tag}>…</${a.tag}> ${wording(a.guide, { user: ctx.userName })}`)].join('\n')
}

/** 執行回覆裡的標籤，回傳做了哪些事（顯示用的文字）。 */
export async function runActions(found: { tag: string; text: string }[], ctx: ChatLinkContext, choices: LinkChoices = {}): Promise<string[]> {
  const done: string[] = []
  const open = openActions(ctx, choices)
  for (const { tag, text } of found) {
    const action = open.find((a) => a.tag === tag)
    if (!action || !text.trim()) continue
    try {
      await action.run(text.trim(), ctx)
      done.push(t(action.label))
    } catch (err) { console.warn('[links] action failed', tag, err) }
  }
  return done
}

/** 所有功能登記過的標籤，不管有沒有開：關掉的也不能露在氣泡裡。 */
export const knownTags = (): string[] => installed.value.flatMap((f) => (f.chat?.actions ?? []).map((a) => a.tag))
export { parseReply } from './tags'
