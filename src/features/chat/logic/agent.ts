// 聊天的 Agent 模式：把 core/agent 的迴圈接到這段對話——誰在說話、最近做過什麼、要不要先問你。
import { agentLimit, linksBeside, runAgent, toolsFor, type AgentStep, type AgentTool, type Round } from '@/core/agent'
import { aiReady, type AiMessage } from '@/core/ai'
import type { TalkExtra } from '@/core/feature'
import { deeds, type PromptContext } from '@/core/prompt'
import type { ThreadDetail } from '../data/repo'
import type { ChatContact, ChatMessage } from '../types'
import { whoIs } from './group'
import { readReply } from './speak'

/** 一次回覆裡的一輪：說了什麼、用了哪些工具、工具放進對話的東西。 */
export interface Said extends Round { extras: { who?: string; extra: TalkExtra }[] }
export const plain = (raw: string): Said => ({ raw, steps: [], extras: [] })

/** 這段對話能用的工具；沒開 Agent 模式就沒有。沒綁角色卡的對話不能做事，和其他動作一樣。 */
export const toolsOf = (contact: ChatContact): AgentTool[] => (contact.agent && aiReady.value && (contact.characterId || contact.members) ? toolsFor(contact.links) : [])
/** 換成用工具做的動作，提示詞裡就不再教他寫標記。 */
export const beside = (contact: ChatContact, tools: AgentTool[]): ChatContact => (tools.length ? { ...contact, links: linksBeside(tools, contact.links) } : contact)

/** 等你同意的那一步。 */
const waiting = new Map<string, (yes: boolean) => void>()
export const decide = (stepId: string, yes: boolean): void => waiting.get(stepId)?.(yes)
const approval = (step: AgentStep, signal: AbortSignal): Promise<boolean> => new Promise<boolean>((resolve, reject) => {
  waiting.set(step.id, resolve)
  signal.addEventListener('abort', () => reject(new Error('aborted')), { once: true })
}).finally(() => waiting.delete(step.id))

/** 停下來或出錯時，還沒做完的那一步不能一直寫著進行中。 */
export const settle = (steps: AgentStep[]): AgentStep[] => steps.map((s) => (s.state === 'waiting' || s.state === 'running' ? { ...s, state: 'failed' } : s))
export const worked = (rounds: Said[]): boolean => rounds.some((r) => r.steps.some((s) => s.state === 'done'))

export interface Work {
  thread: ThreadDetail
  /** 重新生成時，被換掉的那一輪也要算進「最近做過」。 */
  before: ChatMessage[]
  ctx: PromptContext
  tools: AgentTool[]
  signal: AbortSignal
  ask: (more: AiMessage[], note: string, onText: (raw: string) => void) => Promise<string>
  onRounds: (rounds: Said[]) => void
  onWait: (step: AgentStep) => void
}

export async function work({ thread: { contact }, before, ctx, tools, signal, ask, onRounds, onWait }: Work): Promise<Said[]> {
  const extras = new Map<number, Said['extras']>()
  let now: Round[] = []
  const all = (): Said[] => now.map((r, i) => ({ ...r, extras: extras.get(i) ?? [] }))
  const { char, user } = ctx.variables
  await runAgent({
    user, tools, limit: agentLimit.value, signal, ask,
    did: deeds(before).flatMap((d) => d.did.map((x) => `${d.time} ${x}`.trim())),
    context: (raw) => {
      // 群聊裡，前面最後說話的那位就是要做事的人。
      const lines = contact.members ? readReply(raw, contact, ctx).lines : []
      const speaker = contact.members && (whoIs(contact, lines.at(-1)?.who) ?? contact.members.find((m) => !m.muted))
      const round = Math.max(0, now.length - 1)
      const post = (extra: TalkExtra): void => { extras.set(round, [...extras.get(round) ?? [], { who: speaker?.id, extra }]) }
      return {
        who: speaker?.id,
        ctx: { chatId: contact.id, characterId: speaker?.id ?? contact.characterId, personaId: contact.personaId, charName: speaker?.name ?? char, userName: user, post },
      }
    },
    approve: (step) => { onWait(step); return approval(step, signal) },
    onChange: (rounds) => { now = rounds; onRounds(all()) },
  })
  return all()
}
