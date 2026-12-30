// 自動整理記憶：聊滿幾則就在背後看一次剛聊的，記下新的事、改掉變了的事。只動 AI 自己寫的，你寫的不改。
import { aiReady } from '@/core/ai'
import { loadRepo } from '@/core/feature'
import { formatDateTime, i18n } from '@/core/i18n'
import { callMe, listCharacters, meFor } from '@/core/identity'
import { askOnce, callMember, type MemoryItem } from '@/core/prompt'
import { newId } from '@/core/storage'
import { wording } from '@/core/wording'
import type { ChatRepo, ThreadDetail } from '../data/repo'
import type { ChatContact, ChatMessage } from '../types'
import { fromText } from './memoryItems'
import { scriptOf } from './script'

/** 每幾則整理一次；0 是關閉。 */
export const MEMORY_EVERY = [30, 50, 100, 0] as const
const USUAL = 50
export const everyOf = ({ memoryEvery }: Pick<ChatContact, 'memoryEvery'> = {}): number => memoryEvery ?? USUAL
/** 一次最多看幾則：以前就聊了很多的對話，第一次不會整段都送出去。 */
const MOST = 120
/** 前面再多附幾則，才看得懂在接什麼話。 */
const BEFORE = 6
const NEW = 5
const LONG = 200
const KEYS = 5
const TRAIL = 5

const spoken = (m: ChatMessage): boolean => !m.event && !m.steps
/** 還沒整理過、已經聊滿的那些；還不到時候就沒有。 */
export function freshLines({ contact, messages }: ThreadDetail): ChatMessage[] | undefined {
  const every = everyOf(contact)
  const fresh = messages.filter((m) => spoken(m) && m.at > (contact.tidied ?? 0))
  return every && fresh.length >= every ? fresh.slice(-MOST) : undefined
}

export type Change = { of: number[]; text: string; keywords: string[] }
const bare = (s: string): string => s.replace(/[\s\p{P}\p{S}]/gu, '').toLowerCase()
/** 一行一件：「內容」「內容｜關鍵字」是新的，「3 → 內容」「3、7 → 內容」是改掉或合成一件。 */
export function readChanges(text: string): Change[] {
  return text.split('\n').flatMap((line) => {
    const row = line.replace(/^\s*[-*•·]\s*/, '').trim()
    const edit = /^[「[（(]?(?:编号|編號|#)?\s*(\d+(?:\s*[、,，和+]\s*\d+)*)\s*[\]）)]?\s*(?:→|->|=>|⇒|➜)\s*(.+)$/.exec(row)
    const [said = '', keys = ''] = (edit ? edit[2] : row.replace(/^\d+\s*[.、)）]\s*/, '')).split(/\s*[｜|]\s*/)
    const body = said.replace(/^「([^「」]*)」$/, '$1').trim()
    if (!body || /^(?:没有|沒有|无|無)[。.]?$/.test(body) || /^<\/?\w+>$/.test(body)) return []
    return [{ of: edit ? edit[1].split(/\D+/).map(Number) : [], text: body.slice(0, LONG), keywords: keys.split(/[、,，\s]+/).map((k) => k.trim()).filter(Boolean).slice(0, KEYS) }]
  })
}

/** 有編號的是 AI 寫的，照列出來的順序。 */
const own = (items: MemoryItem[]): MemoryItem[] => items.filter((x) => x.by === 'him')
/** 套用到現在的記憶上。listed：問的時候編號對到哪一條；後來被你刪掉或改過的就不動。 */
export function applyChanges(items: MemoryItem[], changes: Change[], listed: MemoryItem[], at = Date.now()): { items: MemoryItem[]; kept: string[] } {
  let out = [...items]
  const kept: string[] = []
  const known = new Set(items.map((x) => bare(x.text)))
  const put = (text: string): boolean => !!bare(text) && !known.has(bare(text)) && !!known.add(bare(text))
  for (const { of, text, keywords } of changes.filter((c) => c.of.length)) {
    const old = of.flatMap((n) => out.find((x) => x.id === listed[n - 1]?.id && x.text === listed[n - 1].text) ?? [])
    if (!old.length || !put(text)) continue
    const sources = old.flatMap(({ sources = [], ...x }) => [x, ...sources]).slice(0, TRAIL)
    const next: MemoryItem = { ...old[0], text, at, sources, ...(keywords.length ? { keywords } : {}) }
    out = out.flatMap((x) => (x.id === old[0].id ? [next] : old.includes(x) ? [] : [x]))
    kept.push(text)
  }
  const fresh = changes.filter((c) => !c.of.length && put(c.text)).slice(0, NEW)
  kept.push(...fresh.map((c) => c.text))
  return { kept, items: [...fresh.map(({ text, keywords }) => ({ id: newId(), text, by: 'him' as const, at, ...(keywords.length ? { keywords } : {}) })), ...out] }
}

const itemsOf = ({ memoryItems, memory }: ChatContact): MemoryItem[] => memoryItems ?? fromText(memory ?? '', [])
async function look({ contact, messages }: ThreadDetail, fresh: ChatMessage[], items: MemoryItem[]): Promise<Change[]> {
  const t = (key: string): string => i18n.global.t(`chat.memory.${key}`)
  const [me, cards] = await Promise.all([meFor(contact), listCharacters()])
  const names = { user: callMe(me), char: cards.find((c) => c.id === contact.characterId)?.name ?? contact.name }
  const script = (list: ChatMessage[]): string => scriptOf(contact, list, names).join('\n')
  const first = messages.indexOf(fresh[0])
  const mine = own(items)
  const known = [...mine.map((x, i) => `${i + 1}. ${x.text}`), ...items.filter((x) => x.by !== 'him').map((x) => `- ${x.text}`)].join('\n')
  const system = contact.members
    ? wording('chat.memory.groupAuto', { group: contact.name, names: contact.members.map(callMember).join('、'), user: names.user })
    : wording('chat.memory.auto', names)
  const parts: [string, string][] = [['known', known], ['before', script(messages.slice(Math.max(0, first - BEFORE), first))], ['fresh', script(fresh)]]
  const content = [wording('prompt.now', { now: formatDateTime(new Date()) }), ...parts.filter(([, text]) => text).map(([key, text]) => `${t(key)}\n${text}`)].join('\n\n')
  return readChanges(await askOnce(system, content))
}

const busy = new Set<string>()
/** 沒成功時，再多聊幾則才重試，不會每次回覆都送一次。 */
const RETRY = 10
const failed = new Map<string, number>()

/** 該整理時整理一次，回傳記下了什麼。messageId：記下的事寫在哪一則下面。 */
export async function autoTidy(chatId: string, messageId: string): Promise<string[]> {
  if (!aiReady.value || busy.has(chatId)) return []
  const repo = await loadRepo<ChatRepo>('chat')
  const thread = await repo.getThread(chatId)
  const fresh = thread && freshLines(thread)
  if (!fresh || fresh.length < (failed.get(chatId) ?? 0)) return []
  busy.add(chatId)
  try {
    const listed = itemsOf(thread.contact)
    const changes = await look(thread, fresh, listed)
    let kept: string[] = []
    await repo.change(chatId, (now) => {
      const done = applyChanges(itemsOf(now), changes, own(listed))
      kept = done.kept
      const tidied = fresh.at(-1)!.at
      return kept.length ? { tidied, memoryItems: done.items, memory: done.items.map((x) => x.text).join('\n') } : { tidied }
    })
    failed.delete(chatId)
    if (kept.length) await repo.markKept(chatId, messageId, kept)
    return kept
  } catch (err) {
    failed.set(chatId, Math.min(fresh.length + RETRY, MOST))
    throw err
  } finally {
    busy.delete(chatId)
  }
}
