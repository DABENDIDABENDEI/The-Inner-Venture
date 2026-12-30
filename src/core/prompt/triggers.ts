import { matchKeys } from './keys'
import { entrySettings } from './settings'
import type { Decision, HistoryLine, PromptContext, Reason } from './types'

type Rule = Decision['entry']
interface Turn {
  history: HistoryLine[]
  end: number
  index: number
  seed: string
  last: Map<Rule, number>
}

// 同一對話的同一輪固定抽樣，重開預覽不會重新抽取或改動聊天記錄。
function roll(seed: string): number {
  let n = 2166136261
  for (let i = 0; i < seed.length; i++) n = Math.imul(n ^ seed.charCodeAt(i), 16777619)
  return (n >>> 0) / 4294967296 * 100
}

/** 這一輪要看的訊息，最新的在前面。 */
const recent = ({ history, end }: Turn, depth: number): string[] =>
  history.slice(Math.max(0, end - depth), end).reverse().map((line) => line.content)

function activate(entry: Rule, turn: Turn, reason: Reason, key?: string, source?: string): Decision {
  const active = roll(JSON.stringify([turn.seed, entry.bookId, entry.id])) < entry.probability
  if (active) turn.last.set(entry, turn.index)
  return { entry, active, reason: active ? reason : 'probability', key, source }
}

function evaluate(entry: Rule, turn: Turn): Decision {
  const previous = turn.last.get(entry)
  if (previous !== undefined) {
    const elapsed = turn.index - previous
    const remaining = entry.duration - elapsed + 1
    if (remaining > 0) return { entry, reason: 'duration', active: true, remaining }
    if (remaining + entry.cooldown > 0) return { entry, reason: 'cooldown', active: false, remaining: remaining + entry.cooldown }
  }
  if (entry.always) return activate(entry, turn, 'always')
  const { key, ok } = matchKeys(entry, recent(turn, entry.scanDepth))
  if (ok) return activate(entry, turn, 'keyword', key)
  return { entry, reason: key ? 'secondary' : 'unmatched', active: false, key }
}

// 每條規則每回合最多判定一次機率，互相引用也會停止。
function cascade(decisions: Decision[], turn: Turn) {
  const sources = decisions.filter((d) => d.active)
  const waiting = new Set(decisions.filter((d) => d.entry.recursive && (d.reason === 'unmatched' || d.reason === 'secondary')))
  for (const source of sources) {
    for (const d of waiting) {
      const { key, ok } = matchKeys(d.entry, [source.entry.content, ...recent(turn, d.entry.scanDepth)])
      if (!ok) continue
      waiting.delete(d)
      Object.assign(d, activate(d.entry, turn, 'recursive', key, source.entry.title))
      if (d.active) sources.push(d)
    }
  }
}

export function triggered(ctx: PromptContext, hasSlot: boolean): Decision[] {
  const rules = ctx.entries.filter((e) => e.on).map((e) => ({ ...e, ...entrySettings(e) }))
  const skipped: Decision[] = []
  const available = rules.filter((entry) => {
    if (entry.content.trim() && (hasSlot || entry.position !== 'prompt')) return true
    skipped.push({ entry, active: false, reason: entry.content.trim() ? 'noSlot' : 'empty' })
    return false
  })
  const { history, chatId } = ctx
  const ends: number[] = []
  if (available.some((e) => e.cooldown || e.duration)) {
    // 按歷史使用者訊息重演過去回合。本次預覽只計一次。
    for (let i = 0; i < history.length - 1; i++) if (history[i].role === 'user') ends.push(i + 1)
  }
  ends.push(history.length)
  const last = new Map<Rule, number>()
  let decisions: Decision[] = []
  ends.forEach((end, index) => {
    // 用該輪開始前的歷史長度，讓空白試算、草稿和同一則正式輸入得到相同結果。
    const seed = JSON.stringify([chatId, history[end - 1]?.role === 'user' ? end - 1 : end])
    const turn = { history, end, index, seed, last }
    decisions = available.map((entry) => evaluate(entry, turn))
    cascade(decisions, turn)
  })
  const byRule = new Map(decisions.concat(skipped).map((d) => [d.entry, d]))
  return rules.sort((a, b) => b.priority - a.priority).map((entry) => byRule.get(entry)!)
}
