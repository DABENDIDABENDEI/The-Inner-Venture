// 真的問 AI：把組好的提示詞裁到長度內送出去。沒有設定 API 時呼叫的人要先用 aiReady 判斷。
import { activeProfile, chat, type AiMessage, type ChatOptions } from '@/core/ai'
import { isUsable, loadRepo } from '@/core/feature'
import { i18n } from '@/core/i18n'
import { knownTags, parseReply } from '@/core/links'
import { readImage } from '@/core/storage'
import { assemblePrompt } from './assemble'
import { contextFor, getCard, type PromptThread } from './context'
import { fitLines } from './tokens'
import type { PromptContext, PromptLine } from './types'

const t = (key: string, args: Record<string, unknown> = {}): string => i18n.global.t(`prompt.${key}`, args)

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

export function budgetedLines(ctx: PromptContext): PromptLine[] {
  const { contextLength, maxTokens } = activeProfile.value!.params
  return fitLines(assemblePrompt(ctx).lines, Math.max(1000, contextLength - maxTokens)).lines
}

/** 讓他接著說。上一句是他自己說的（或還沒人說話）時，補一句請他主動開口。 */
export async function askReply(ctx: PromptContext, options?: ChatOptions): Promise<string> {
  const messages = await toMessages(ctx, budgetedLines(ctx))
  if (ctx.history.at(-1)?.role !== 'user') messages.push({ role: 'user', content: t('goOn', ctx.variables) })
  return chat(activeProfile.value!, messages, options)
}

/** 單純交代一件事（整理記憶、寫角色卡），不帶聊天的提示詞。imageIds：要給它看的圖片。 */
export const askOnce = async (system: string, content: string, options?: ChatOptions, imageIds?: string[]): Promise<string> =>
  chat(activeProfile.value!, [{ role: 'system', content: system }, { role: 'user', content, ...await pictures(imageIds) }], options)

/** 在聊天以外的地方以某個角色的身分說一句話（例如空間留言）。會帶上你們最近的聊天和他的世界書。 */
export async function speakAs(characterId: string, task: string, imageIds?: string[]): Promise<string> {
  const card = await getCard(characterId)
  if (!card) throw new Error('Unknown character')
  let thread: PromptThread = { contact: { id: `speak:${characterId}`, name: card.name, characterId }, messages: [] }
  if (isUsable('chat')) {
    const found = await (await loadRepo<{ latestWith(id: string): Promise<PromptThread | undefined> }>('chat')).latestWith(characterId)
    if (found) thread = { ...found, messages: found.messages.slice(-20) }
  }
  const ctx = await contextFor(thread)
  const messages = await toMessages(ctx, budgetedLines(ctx))
  const raw = await chat(activeProfile.value!, [...messages, { role: 'user', content: task, ...await pictures(imageIds) }])
  return parseReply(raw, knownTags()).text
}
