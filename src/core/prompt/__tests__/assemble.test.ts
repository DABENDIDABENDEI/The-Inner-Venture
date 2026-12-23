import { describe, expect, it } from 'vitest'
import { assemblePrompt, entrySettings, type EntryRule, type PromptContext } from '../index'

function entry(id: string, patch: Partial<EntryRule> = {}): EntryRule {
  return { id, title: id, content: id, keys: [], always: true, on: true, ...patch }
}
function data(entries: EntryRule[], messages = ['first', 'second', 'third']): PromptContext {
  return {
    chatId: 'chat', entries,
    variables: { char: 'Alice', user: 'Bob', char_card: 'card', persona: 'persona' },
    blocks: [
      { title: 'base', on: true, role: 'system', text: '{{char}} / {{user}}' },
      { title: 'book', on: true, role: 'system', text: '{{worldbook}}' },
      { title: 'char', on: true, role: 'system', text: '{{char_card}}' },
      { title: 'user', on: true, role: 'system', text: '{{persona}}' },
    ],
    history: messages.map((content, i) => ({ id: String(i), role: 'user', content })),
  }
}
const order = (ctx: PromptContext) => assemblePrompt(ctx).messages.map((m) => m.content)

describe('worldbook insertion', () => {
  it('defaults old entries and normalizes invalid input without losing zeroes', () => {
    expect(entrySettings()).toEqual({
      position: 'prompt', role: 'system', depth: 4, scanDepth: 10, recursive: false,
      probability: 100, priority: 100, duration: 0, cooldown: 0,
    })
    expect(entrySettings({ depth: -8, probability: 0, scanDepth: 0, priority: Infinity }))
      .toMatchObject({ depth: 0, probability: 0, scanDepth: 1, priority: 100 })
  })
  it('keeps exact anchors, order, role and original depth boundaries', () => {
    const ctx = data([
      entry('world'), entry('pre', { position: 'beforeCard' }), entry('post', { position: 'afterCard' }),
      entry('lead', { position: 'beforeChat' }), entry('end', { position: 'depth', depth: 0, role: 'assistant' }),
      entry('low', { position: 'depth', depth: 1 }), entry('high', { position: 'depth', depth: 1, priority: 200 }),
      entry('early', { position: 'depth', depth: 20 }), entry('middle', { position: 'depth', depth: 2 }),
    ])
    ctx.history[1].role = 'assistant'
    expect(order(ctx)).toEqual(['Alice / Bob', 'world', 'pre', 'card', 'post', 'persona', 'lead', 'early',
      'first', 'middle', 'second', 'high', 'low', 'third', 'end'])
    expect(assemblePrompt(ctx).messages.at(-1)).toEqual({ role: 'assistant', content: 'end' })
    expect(assemblePrompt(ctx).decisions.find((d) => d.entry.id === 'early')?.actualDepth).toBe(3)
    expect(ctx.history).toHaveLength(3)
  })
  it('keeps equal priority stable and handles empty history', () => {
    const ctx = data(['a', 'b'].map((id) => entry(id, { position: 'depth' })), [])
    expect(order(ctx).slice(-2)).toEqual(['a', 'b'])
  })
  it('respects disabled slots and only inserts an inline slot once', () => {
    const ctx = data([entry('world'), entry('depth', { position: 'depth' })])
    ctx.blocks[1].on = false
    expect(order(ctx)).not.toContain('world')
    expect(order(ctx)).toContain('depth')
    expect(assemblePrompt(ctx).decisions[0].reason).toBe('noSlot')
    ctx.blocks[1].on = true
    ctx.blocks[1].text = 'before{{ worldbook }}after{{worldbook}}'
    expect(order(ctx).slice(1, 5)).toEqual(['before', 'world', 'after', 'card'])
  })
  it('does not interpret variables inside chat messages or card text', () => {
    const ctx = data([entry('off', { on: false }), entry('blank', { content: ' ' })], ['{{user}}'])
    ctx.variables.char_card = '{{worldbook}}'
    expect(order(ctx)).toEqual(['Alice / Bob', '{{worldbook}}', 'persona', '{{user}}'])
  })
})

describe('selection', () => {
  it('checks only the last N messages, case insensitively and independently of insertion depth', () => {
    const rule = entry('test', { always: false, keys: ['SEC'], scanDepth: 1, position: 'depth', depth: 99 })
    expect(order(data([rule]))).not.toContain('test')
    rule.scanDepth = 2
    expect(assemblePrompt(data([rule])).decisions[0]).toMatchObject({ reason: 'keyword', key: 'SEC', actualDepth: 3 })
  })
  it('can follow a chain once, without activating unrelated cycles or nonrecursive entries', () => {
    const rules = [
      entry('end', { always: false, recursive: true, keys: ['middle'] }),
      entry('middle', { always: false, recursive: true, keys: ['start', 'end'] }),
      entry('start'), entry('plain', { always: false, keys: ['end'] }),
      entry('loop', { always: false, recursive: true, keys: ['loop'] }),
    ]
    const out = assemblePrompt(data(rules, []))
    expect(out.decisions.filter((d) => d.active).map((d) => d.entry.id)).toEqual(['end', 'middle', 'start'])
    expect(out.decisions[0]).toMatchObject({ reason: 'recursive', key: 'middle', source: 'middle' })
  })
  it('applies probability once per turn, including at the boundaries', () => {
    const ctx = data([entry('never', { probability: 0 }), entry('maybe', { probability: 50 }), entry('always')])
    const result = assemblePrompt(ctx)
    expect(assemblePrompt(ctx)).toEqual(result)
    expect(result.decisions[0]).toMatchObject({ active: false, reason: 'probability' })
    expect(result.decisions[2].active).toBe(true)
  })
  it('keeps the same probability sample for an empty preview and its draft', () => {
    const ctx = data(Array.from({ length: 25 }, (_, i) => entry(String(i), { probability: 50 })))
    ctx.history[2].role = 'assistant'
    const before = assemblePrompt(ctx).decisions
    ctx.history.push({ id: 'draft', role: 'user', content: 'new' })
    expect(assemblePrompt(ctx).decisions).toEqual(before)
  })
  it('counts extra turns then cooldown, ignoring intervening assistant messages', () => {
    const rule = entry('timer', { always: false, keys: ['hit'], duration: 1, cooldown: 1, scanDepth: 1 })
    const ctx = data([rule], ['hit', 'reply', 'nothing', 'hit', 'hit'])
    ctx.history[1].role = 'assistant'
    const reasons = [1, 3, 4, 5].map((n) => assemblePrompt({ ...ctx, history: ctx.history.slice(0, n) }).decisions[0].reason)
    expect(reasons).toEqual(['keyword', 'duration', 'cooldown', 'keyword'])
  })
})
