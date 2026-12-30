// 真的問 AI：把組好的提示詞裁到長度內送出去。沒有設定 API 時呼叫的人要先用 aiReady 判斷。
import { activeProfile, chat, type AiMessage, type ApiProfile, type ChatOptions } from '@/core/ai'
import { isUsable, loadRepo } from '@/core/feature'
import { knownTags, parseReply, type Reach } from '@/core/links'
import { wording } from '@/core/wording'
import { readImage } from '@/core/storage'
import { assemblePrompt } from './assemble'
import { contextFor, getCard, type PromptThread } from './context'
import { estimateTokens, fitLines } from './tokens'
import type { PromptContext, PromptLine } from './types'

async function imageUrl(id: string): Promise<string | undefined> {
  const blob = await readImage(id)
  if (!blob) return
  return new Promise((resolve) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => resolve(undefined)
    reader.readAsDataURL(blob)
  })
}

/** 讀不到的圖直接略過。 */
async function pictures(ids: string[] = []): Promise<Pick<AiMessage, 'images'>> {
  const images = (await Promise.all(ids.map(imageUrl))).filter((url): url is string => !!url)
  return images.length ? { images } : {}
}

/** 只附上他還沒回過的那幾張圖，舊的不重送。 */
async function toMessages(ctx: PromptContext, lines: PromptLine[]): Promise<AiMessage[]> {
  const answered = ctx.history.map((h) => h.role).lastIndexOf('assistant')
  const fresh = new Map(ctx.history.slice(answered + 1).flatMap((h) => (h.imageId ? [[h.id, h.imageId] as const] : [])))
  return Promise.all(lines.map(async ({ role, content, historyId }) => {
    const image = historyId && fresh.get(historyId)
    return { role, content, ...await pictures(image ? [image] : []) }
  }))
}

/** spare：另外還要放的內容有多長，先從長度裡扣掉。 */
export function budgetedLines(ctx: PromptContext, spare = 0): PromptLine[] {
  const { contextLength, maxTokens } = activeProfile.value!.params
  return fitLines(assemblePrompt(ctx).lines, Math.max(1000, contextLength - maxTokens - spare)).lines
}

/** 讓他接著說。上一句是他自己說的（或還沒人說話）時，補一句請他主動開口。cue：剛發生的事，請他主動提起。also：最後再交代一件事（例如順便寫回覆建議）。more：這一輪已經來回過的（Agent 用工具的過程）。 */
export async function askReply(ctx: PromptContext, { also, cue, more = [], ...options }: ChatOptions & { also?: string; cue?: string; more?: AiMessage[] } = {}): Promise<string> {
  const spare = [also ?? '', ...more.map((m) => m.content)].reduce((n, x) => n + estimateTokens(x), 0)
  const messages = await toMessages(ctx, budgetedLines(ctx, spare))
  const { char, user } = ctx.variables
  if (cue) messages.push({ role: 'user', content: ctx.group ? wording('prompt.group.cue', { names: char, user, moment: cue }) : wording('prompt.cue', { char, user, moment: cue }) })
  else if (ctx.history.at(-1)?.role !== 'user') messages.push({ role: 'user', content: ctx.group ? wording('prompt.group.goOn', { names: char, user }) : wording('prompt.goOn', { char, user }) })
  messages.push(...more)
  if (also) messages.push({ role: 'system', content: also })
  return chat(activeProfile.value!, messages, options)
}

/** 單純交代一件事（整理記憶、寫角色卡），不帶聊天的提示詞。imageIds：要給它看的圖片。profile：不用主要的那組時指定。 */
export const askOnce = async (system: string, content: string, { profile, ...options }: ChatOptions & { profile?: ApiProfile } = {}, imageIds?: string[]): Promise<string> =>
  chat(profile ?? activeProfile.value!, [{ role: 'system', content: system }, { role: 'user', content, ...await pictures(imageIds) }], options)

/** 要寫的東西比平常長時，至少留這麼多字給回覆。使用者設得更大就照使用者的。 */
const roomy = (p: ApiProfile, tokens = 0): ApiProfile => (p.params.maxTokens >= tokens ? p : { ...p, params: { ...p.params, maxTokens: tokens } })

/** 帶著一段對話的來龍去脈，請他做一件事。一律用線上那組。回傳文字和他寫的標記，要不要照標記做由呼叫的人決定；不會照做的，reach 要寫 none，他才不會說做了。tokens：回覆會很長時，至少要留多少。 */
export async function askAs(thread: PromptThread, task: string, imageIds?: string[], reach: Reach = 'all', tokens?: number): Promise<ReturnType<typeof parseReply>> {
  const ctx = await contextFor(thread, true, reach)
  const messages = await toMessages(ctx, budgetedLines(ctx))
  return parseReply(await chat(roomy(activeProfile.value!, tokens), [...messages, { role: 'user', content: task, ...await pictures(imageIds) }]), knownTags())
}

/** 在聊天以外的地方以某個角色的身分說一句話（例如空間留言）。會帶上你們最近的聊天和他的世界書。 */
export async function speakAs(characterId: string, task: string, imageIds?: string[], tokens?: number): Promise<string> {
  const card = await getCard(characterId)
  if (!card) throw new Error('Unknown character')
  let thread: PromptThread = { contact: { id: `speak:${characterId}`, name: card.name, characterId }, messages: [] }
  if (isUsable('chat')) {
    const found = await (await loadRepo<{ latestWith(id: string): Promise<PromptThread | undefined> }>('chat')).latestWith(characterId)
    if (found) thread = { ...found, messages: found.messages.slice(-20) }
  }
  return (await askAs(thread, task, imageIds, 'none', tokens)).text
}
