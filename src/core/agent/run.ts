// Agent 的迴圈：問模型 → 它說要用哪些工具 → 做完把結果交回去 → 再問，直到它不再用工具，或次數用完。
// 這裡不認得聊天：要怎麼問、誰來同意、畫面怎麼更新都由呼叫的人給，所以別的功能也能拿來跑一件事。
import type { AiMessage } from '@/core/ai'
import type { ToolContext } from '@/core/feature'
import { i18n } from '@/core/i18n'
import { newId } from '@/core/storage'
import { wording } from '@/core/wording'
import { describeTools, hideCalls, readCalls } from './protocol'
import { permissionOf, toolLabel } from './tools'
import type { AgentStep, AgentTool, Call, Round } from './types'

const PER_ROUND = 5
const PATIENCE = 20
const RESULT = 3000
const t = (key: string, args: Record<string, unknown> = {}): string => i18n.global.t(`prompt.agent.${key}`, args)

export interface AgentJob {
  user: string
  tools: AgentTool[]
  /** 最多問幾次。 */
  limit: number
  signal: AbortSignal
  /** 最近做過的，免得又做一次。 */
  did?: string[]
  /** 問一次模型。more 是接在聊天後面的來回，note 是最後要交代的話。 */
  ask: (more: AiMessage[], note: string, onText: (raw: string) => void) => Promise<string>
  /** 這一步由誰做；before 是它前面寫的字（群聊用來看是誰說的）。 */
  context: (before: string) => { who?: string; ctx: Omit<ToolContext, 'signal' | 'progress'> }
  /** 要先問過使用者的，等他決定。 */
  approve: (step: AgentStep) => Promise<boolean>
  /** 有進展就叫一次；rounds 是到目前為止的全部。 */
  onChange: (rounds: Round[]) => void
}

const inTime = <T>(work: Promise<T>, signal: AbortSignal, seconds = PATIENCE): Promise<T> => new Promise((resolve, reject) => {
  const timer = setTimeout(() => reject(new Error(t('slow'))), seconds * 1000)
  signal.addEventListener('abort', () => reject(new Error('aborted')), { once: true })
  work.then(resolve, reject).finally(() => clearTimeout(timer))
})

/** 參數寫成一行給人看，例如「1 月 3 日 · 7」。 */
const shortInput = (input: Call['input']): string => Object.values(input).join(' · ').replace(/\s+/g, ' ').slice(0, 80)

/** 少了哪些一定要寫的。 */
const lacking = (tool: AgentTool, input: Call['input']): string[] => tool.input.filter((name) => !name.endsWith('?') && !input[name])

function makeStep({ tool: name, input, at }: Call, job: AgentJob, raw: string): { step: AgentStep; tool?: AgentTool } {
  const tool = job.tools.find((x) => x.name === name)
  const { who } = job.context(raw.slice(0, at))
  return { tool, step: { id: newId(), tool: name, label: tool ? toolLabel(tool) : name, icon: tool?.icon ?? 'question', state: 'running', ask: shortInput(input), ...(tool?.kind === 'write' ? { write: true } : {}), ...(who ? { who } : {}) } }
}

/** 做一步，把結果寫在 step 上。回傳給模型看的文字。 */
async function carry(call: Call, step: AgentStep, tool: AgentTool | undefined, job: AgentJob, { raw, seen, tell }: { raw: string; seen: Map<string, string>; tell: () => void }): Promise<string> {
  const fail = (text: string, state: AgentStep['state'] = 'failed'): string => { Object.assign(step, { state, text }); return text }
  if (!tool) return fail(t('unknown', { names: job.tools.map((x) => x.name).join('、') }))
  if (call.broken) return fail(t('broken'))
  const lack = lacking(tool, call.input)
  if (lack.length) return fail(t('missing', { names: lack.join('、') }))
  const key = `${tool.name}${JSON.stringify(call.input)}`
  const before = seen.get(key)
  if (before !== undefined) { step.state = 'done'; return tool.kind === 'write' ? t('again') : before }
  if (permissionOf(tool) === 'ask') {
    step.state = 'waiting'
    tell()
    if (!await job.approve(step)) return fail(t('denied', { user: job.user }), 'denied')
    step.state = 'running'
    tell()
  }
  try {
    const { ctx } = job.context(raw.slice(0, call.at))
    const progress = (now: string): void => { step.brief = now; tell() }
    const out = await inTime(tool.run(call.input, { ...ctx, signal: job.signal, progress }), job.signal, tool.seconds)
    const { text, brief } = typeof out === 'string' ? { text: out, brief: undefined } : out
    const full = (text.trim() || t('nothing')).slice(0, RESULT)
    Object.assign(step, { state: 'done', text: full, brief })
    seen.set(key, full)
    return full
  } catch (err) {
    if (job.signal.aborted) throw err
    console.warn('[agent] tool failed', tool.name, err)
    return fail(t('failed', { text: err instanceof Error ? err.message : '' }))
  }
}

const guideFor = ({ tools, user, did = [] }: AgentJob): string => [
  wording('prompt.agent.guide', { user }), describeTools(tools, user), did.length ? `${wording('prompt.agent.did')}\n${did.map((x) => `- ${x}`).join('\n')}` : '',
].filter(Boolean).join('\n')

export async function runAgent(job: AgentJob): Promise<Round[]> {
  const rounds: Round[] = []
  const more: AiMessage[] = []
  const seen = new Map<string, string>()
  const guide = guideFor(job)
  for (let n = 1; n <= job.limit; n++) {
    const last = n === job.limit
    const round: Round = { raw: '', steps: [] }
    rounds.push(round)
    const tell = (): void => job.onChange(rounds)
    const raw = await job.ask(more, last ? wording('prompt.agent.last', { user: job.user }) : guide, (text) => { round.raw = hideCalls(text); tell() })
    round.raw = hideCalls(raw)
    const calls = last ? [] : readCalls(raw).slice(0, PER_ROUND)
    tell()
    if (!calls.length) break
    const results: string[] = []
    for (const call of calls) {
      const { step, tool } = makeStep(call, job, raw)
      round.steps.push(step)
      tell()
      results.push(`${call.tool}：${await carry(call, round.steps.at(-1)!, tool, job, { raw, seen, tell })}`)
      tell()
    }
    more.push({ role: 'assistant', content: raw }, { role: 'user', content: wording('prompt.agent.result', { user: job.user, results: results.join('\n') }) })
  }
  return rounds
}
