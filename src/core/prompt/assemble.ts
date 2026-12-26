import type { Decision, Position, PromptContext, PromptLine, Role } from './types'
import { triggered } from './triggers'
import { hasSlot, slotList, substitute, type Place } from './slots'

function entryLine(decision: Decision, ctx: PromptContext): PromptLine {
  const { role, content } = decision.entry
  return { role, content: substitute(content, ctx.variables), decision }
}

/** 世界書條目依位置插入，每個位置只插一次。 */
function inserter(ctx: PromptContext, active: Decision[], out: PromptLine[]) {
  const used = new Set<Position>()
  return (position: Position): void => {
    if (used.has(position)) return
    used.add(position)
    for (const d of active) if (d.entry.position === position) out.push(entryLine(d, ctx))
  }
}

/** 聊天記錄和指定深度的條目。所有深度只計原始訊息，插入條目不會擠動下一個位置。 */
function timeline(ctx: PromptContext, active: Decision[]): PromptLine[] {
  const out: PromptLine[] = []
  const slots = new Map<number, PromptLine[]>()
  for (const d of active) {
    if (d.entry.position !== 'depth') continue
    d.actualDepth = Math.min(d.entry.depth, ctx.history.length)
    const offset = ctx.history.length - d.actualDepth
    slots.set(offset, [...(slots.get(offset) ?? []), entryLine(d, ctx)])
  }
  for (let i = 0; i <= ctx.history.length; i++) {
    out.push(...(slots.get(i) ?? []))
    const message = ctx.history[i]
    if (message) out.push({ role: message.role, content: message.content, historyId: message.id })
  }
  return out
}

/** 預設組完全沒寫到的內容自動補上；寫了但關掉的，尊重使用者不放。 */
function extras(ctx: PromptContext, place: Place): PromptLine[] {
  return slotList().filter((s) => s.place === place).flatMap(({ name: slot }) => {
    const content = (ctx.variables[slot] ?? '').trim()
    return content && !hasSlot(ctx.blocks, slot) ? [{ role: 'system' as const, content, slot }] : []
  })
}

function build(ctx: PromptContext, active: Decision[]): PromptLine[] {
  const out: PromptLine[] = extras(ctx, 'start')
  const insert = inserter(ctx, active, out)
  let placed = false
  function add(raw: string, role: Role, block: string): void {
    const content = substitute(raw, ctx.variables).trim()
    if (content) out.push({ role, content, block })
  }
  function history(): void {
    if (placed) return
    placed = true
    // 預設組沒有角色卡佔位時，兩側條目仍留在歷史之前。
    if (!hasSlot(ctx.blocks, 'char_card', true)) { insert('beforeCard'); insert('afterCard') }
    out.push(...extras(ctx, 'before'))
    insert('beforeChat')
    out.push(...timeline(ctx, active), ...extras(ctx, 'after'))
  }
  for (const block of ctx.blocks) {
    if (!block.on) continue
    for (const part of block.text.split(/({{\s*(?:worldbook|char_card|history)\s*}})/g)) {
      if (/^{{\s*worldbook\s*}}$/.test(part)) insert('prompt')
      else if (/^{{\s*history\s*}}$/.test(part)) history()
      else if (/^{{\s*char_card\s*}}$/.test(part)) {
        insert('beforeCard')
        add(part, block.role, block.title)
        insert('afterCard')
      } else add(part, block.role, block.title)
    }
  }
  history()
  return [...out, ...extras(ctx, 'end')]
}

export function assemblePrompt(ctx: PromptContext) {
  const decisions = triggered(ctx, hasSlot(ctx.blocks, 'worldbook', true))
  const lines = build(ctx, decisions.filter((d) => d.active))
  return { lines, decisions, messages: lines.map(({ role, content }) => ({ role, content })) }
}
