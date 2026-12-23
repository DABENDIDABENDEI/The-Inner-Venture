import type { Decision, Position, PromptContext, PromptLine, Role } from './types'
import { triggered } from './triggers'

/** 只替換模板中的變數，聊天和角色原文中的標記不再解析。 */
function substitute(text: string, vars: PromptContext['variables']) {
  return text.replace(/{{\s*(char|user|char_card|persona)\s*}}/g, (_, key: keyof typeof vars) => vars[key])
}

function entryLine(decision: Decision, ctx: PromptContext): PromptLine {
  const { role, content } = decision.entry
  return { role, content: substitute(content, ctx.variables), decision }
}

function header(ctx: PromptContext, active: Decision[]): PromptLine[] {
  const out: PromptLine[] = []
  const used = new Set<Position>()
  function insert(position: Position) {
    if (used.has(position)) return
    used.add(position)
    for (const d of active) if (d.entry.position === position) out.push(entryLine(d, ctx))
  }
  function add(raw: string, role: Role, block: string) {
    const content = substitute(raw, ctx.variables).trim()
    if (content) out.push({ role, content, block })
  }
  for (const block of ctx.blocks) {
    if (!block.on) continue
    const parts = block.text.split(/({{\s*(?:worldbook|char_card)\s*}})/g)
    for (const part of parts) {
      if (/^{{\s*worldbook\s*}}$/.test(part)) insert('prompt')
      else if (/^{{\s*char_card\s*}}$/.test(part)) {
        insert('beforeCard')
        add(part, block.role, block.title)
        insert('afterCard')
      } else add(part, block.role, block.title)
    }
  }
  // 預設組沒有角色卡佔位時，兩側條目仍留在歷史之前。
  insert('beforeCard')
  insert('afterCard')
  insert('beforeChat')
  return out
}

export function assemblePrompt(ctx: PromptContext) {
  const decisions = triggered(ctx, ctx.blocks.some((b) => b.on && /{{\s*worldbook\s*}}/.test(b.text)))
  const active = decisions.filter((d) => d.active)
  const lines = header(ctx, active)
  const slots = new Map<number, PromptLine[]>()
  for (const d of active) {
    if (d.entry.position !== 'depth') continue
    d.actualDepth = Math.min(d.entry.depth, ctx.history.length)
    const offset = ctx.history.length - d.actualDepth
    const bucket = slots.get(offset) ?? []
    bucket.push(entryLine(d, ctx))
    slots.set(offset, bucket)
  }
  // 所有深度只計原始訊息，插入條目不會擠動下一個位置。
  for (let i = 0; i <= ctx.history.length; i++) {
    for (const line of slots.get(i) ?? []) lines.push(line)
    const message = ctx.history[i]
    if (message) lines.push({ role: message.role, content: message.content, historyId: message.id })
  }
  return { lines, decisions, messages: lines.map(({ role, content }) => ({ role, content })) }
}
