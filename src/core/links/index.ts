// 聊天和其他功能的關聯：從每個開著的功能的 manifest `chat` 收集「他知道的」「可以分享的」「他能做的」。
import { installed, isUsable, type ChatAction, type ChatExtension, type ChatLinkContext, type FeatureManifest, type ShareCard } from '@/core/feature'
import { i18n, everyWay, labeled } from '@/core/i18n'
import { wording } from '@/core/wording'

const t = (key: string): string => i18n.global.t(key)

/** 每段對話自己的開關；沒記的照功能預設。 */
export type LinkChoices = Record<string, boolean>
export interface ChatLink { key: string; kind: 'knows' | 'actions'; app: string; icon: string; label: string; short: string; on: boolean }
/** 在哪裡說話：聊天什麼都能做，短信只能做 anywhere 的，群聊再加上 group 的，其他地方只說話。 */
export type Reach = 'all' | 'anywhere' | 'group' | 'none'
const within = (a: Pick<ChatAction, 'anywhere' | 'group'>, reach: Reach): boolean => {
  if (reach === 'group') return a.group !== 'never' && !!(a.anywhere || a.group)
  return reach !== 'none' && a.group !== 'only' && (reach === 'all' || !!a.anywhere)
}
type Usable = { feature: FeatureManifest; chat: ChatExtension }

const usable = (): Usable[] => installed.value.flatMap((feature) => (feature.chat && isUsable(feature.id) ? [{ feature, chat: feature.chat }] : []))
const isOn = (choices: LinkChoices, key: string, fallback: boolean): boolean => choices[key] ?? fallback

/** 聊天設定裡列出來的開關。 */
export function chatLinks(choices: LinkChoices = {}, reach: Reach = 'all'): ChatLink[] {
  return usable().flatMap(({ feature: f, chat }) => {
    const app = t(f.name)
    return [
      ...(chat.knows ?? []).filter((k) => reach !== 'group' || !k.solo).map((k) => ({ app, icon: k.icon, key: `${f.id}/${k.id}`, kind: 'knows' as const, label: t(k.label), short: t(k.short), on: isOn(choices, `${f.id}/${k.id}`, k.defaultOn) })),
      ...(chat.actions ?? []).filter((a) => within(a, reach)).map((a) => ({ app, icon: a.icon, key: `${f.id}/${a.tag}`, kind: 'actions' as const, label: t(a.label), short: t(a.short), on: isOn(choices, `${f.id}/${a.tag}`, a.defaultOn) })),
    ]
  })
}

/** 使用者讓不讓他知道這一項。key 是「功能/id」；沒有登記過的當成可以。 */
export function mayKnow(key: string, choices: LinkChoices = {}): boolean {
  const [id, item] = key.split('/')
  const known = usable().find((x) => x.feature.id === id)?.chat.knows?.find((k) => k.id === item)
  return !known || isOn(choices, key, known.defaultOn)
}

/** 開著的「近況」。某個功能讀不到資料時跳過，不影響聊天。群聊裡不說 solo 的。 */
export async function lifeText(ctx: ChatLinkContext, choices: LinkChoices = {}, reach: Reach = 'all'): Promise<string> {
  const on = usable().flatMap(({ feature: f, chat }) => (chat.knows ?? []).filter((k) => (reach !== 'group' || !k.solo) && isOn(choices, `${f.id}/${k.id}`, k.defaultOn)))
  const parts = await Promise.all(on.map((k) => k.build(ctx).catch((err) => { console.warn('[links] knows failed', k.id, err); return '' })))
  return parts.map((p) => p.trim()).filter(Boolean).join('\n')
}

export function shareSources() {
  return usable().flatMap(({ feature: f, chat }) => (chat.shares ?? []).map((s) => ({ ...s, key: `${f.id}/${s.id}`, label: t(s.label) })))
}

/** 「＋」裡會打開功能自己的抽屜的那幾格。 */
export const plusSheets = () => usable().flatMap(({ feature: f, chat }) => (chat.sheets ?? []).map((s) => ({ ...s, key: `${f.id}/${s.id}`, label: t(s.label) })))
/** 這張卡片由哪個功能畫。那個功能停用了就沒有，改用一般的分享卡。 */
export function cardOf(key?: string) {
  const [id, card] = (key ?? '').split('/')
  return usable().find((x) => x.feature.id === id)?.chat.cards?.find((c) => c.id === card)
}

/** 要替角色做事，所以只有綁了角色卡的對話才有。 */
function openActions(ctx: ChatLinkContext, choices: LinkChoices, reach: Reach) {
  if (!ctx.characterId || reach === 'none') return []
  return usable().flatMap(({ feature: f, chat }) => (chat.actions ?? []).filter((a) => within(a, reach) && isOn(choices, `${f.id}/${a.tag}`, a.defaultOn)).map((a) => {
    const about = chat.knows?.find((k) => k.id === a.about)
    // 做過的事開頭會是這幾個名稱：標籤做的，和 Agent 模式用同一件事的工具做的；中途換過語言也認得。
    const names = [a.label, ...(f.tools ?? []).filter((x) => x.instead === a.tag).map((x) => x.label)].flatMap(everyWay)
    return { ...a, names, told: !about || isOn(choices, `${f.id}/${about.id}`, about.defaultOn) }
  }))
}

/** 做過的事：什麼時候、runActions 回傳的那幾項。 */
export interface Deed { time: string; did: string[] }
/** 還開著的才說；關掉的、不讓他知道的（例如經期）連做過都不提。 */
const deedLines = (deeds: Deed[], labels: string[]): string[] => deeds
  .map(({ time, did }) => ({ time, did: did.filter((x) => labels.some((l) => x.startsWith(l))) }))
  .filter((x) => x.did.length).map(({ time, did }) => `- ${[time, did.join('；')].filter(Boolean).join(' ')}`)

/** 他能做什麼、現在記了什麼、最近做過什麼。 */
export async function abilityText(ctx: ChatLinkContext, choices: LinkChoices = {}, reach: Reach = 'all', recent: Deed[] = []): Promise<string> {
  const all = openActions(ctx, choices, reach)
  const ready = await Promise.all(all.map((a) => (a.ready ? a.ready(ctx).catch(() => false) : true)))
  const list = all.filter((_, i) => ready[i])
  if (!list.length) return ''
  const lines = await Promise.all(list.map(async (a) => {
    const state = a.told && await a.state?.(ctx).catch((err) => { console.warn('[links] state failed', a.tag, err); return '' })
    return `<${a.tag}>…</${a.tag}> ${wording((reach === 'group' && a.groupGuide) || a.guide, { user: ctx.userName })}${state ? `\n${state}` : ''}`
  }))
  const done = deedLines(recent, list.filter((a) => a.told).flatMap((a) => a.names))
  return [wording('prompt.abilities', { user: ctx.userName }), ...lines, ...(done.length ? ['', wording('prompt.did'), ...done] : [])].join('\n')
}

/** 執行回覆裡的標籤，回傳做了哪些事（顯示用的文字）。本來就這樣、沒有改到的不算。 */
export async function runActions(found: { tag: string; text: string }[], ctx: ChatLinkContext, choices: LinkChoices = {}, reach: Reach = 'all'): Promise<string[]> {
  const done: string[] = []
  const open = openActions(ctx, choices, reach)
  for (const { tag, text } of found) {
    const action = open.find((a) => a.tag === tag)
    if (!action || !text.trim()) continue
    try {
      const what = await action.run(text.trim(), ctx)
      if (what !== false) done.push(what ? labeled(t(action.label), what) : t(action.label))
    } catch (err) { console.warn('[links] action failed', tag, err) }
  }
  return done
}

/** 所有功能登記過的標籤，不管有沒有開：關掉的也不能露在氣泡裡。 */
export const knownTags = (): string[] => installed.value.flatMap((f) => (f.chat?.actions ?? []).map((a) => a.tag))
export { acceptInvite, inviteName, makeInvite, openInvites, togetherNow, type OpenInvite } from './invites'
export { parseReply } from './tags'

/** 功能自己畫的卡片在列表和通知裡寫成一行：[红包] 恭喜发财。 */
export const cardTag = (card?: ShareCard): string => (card?.view ? [`[${card.title}]`, card.note?.split('\n')[0]].filter(Boolean).join(' ') : '')
