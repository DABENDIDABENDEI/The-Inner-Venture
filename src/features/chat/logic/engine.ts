// 他的回覆。放在畫面外面，所以離開聊天室也會繼續寫完；沒在看時加未讀並提醒。
import { reactive, ref } from 'vue'
import { AiError, aiReady } from '@/core/ai'
import { emit } from '@/core/events'
import { featureRoute, loadRepo } from '@/core/feature'
import { knownTags, parseReply, runActions } from '@/core/links'
import { askReply, contextFor, type PromptContext } from '@/core/prompt'
import { newId } from '@/core/storage'
import { lastTurn, splitBubbles } from '@/core/talk'
import { showMessage } from '@/ui'
import type { ChatRepo, ThreadDetail } from '../data/repo'
import { sampleReply } from '../data/samples'
import type { NewMessage } from '../types'
import { isBlocked } from './block'
import { dropIdeas, IDEA_TAG, ideaApi, ideaMode, ideaNote, makeIdeas, readIdeas, saveIdeas } from './ideas'

export type Failure = AiError['kind']
/** roll：每次回覆抽一次，決定「正在輸入」顯示哪一句。 */
export interface Live { bubbles: string[]; replacing: string[]; roll: number }
/** cue：剛發生的事，他是為了這件事主動來說的。 */
interface Job { abort: AbortController; raw: string; keep: boolean; cue?: string }

/** 正在回覆的對話，和目前寫到哪裡。 */
export const live = reactive<Record<string, Live>>({})
export const failures = reactive<Record<string, Failure>>({})
/** 現在開著的聊天室。 */
export const viewing = ref('')
const jobs = new Map<string, Job>()
/** 回覆裡要拿掉的標記：各功能的動作，加上順便寫的回覆建議。 */
const tags = (): string[] => [...knownTags(), IDEA_TAG]
const repo = (): Promise<ChatRepo> => loadRepo<ChatRepo>('chat')

function wait(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(resolve, ms)
    signal.addEventListener('abort', () => { clearTimeout(timer); reject(new Error('aborted')) })
  })
}

async function ask(thread: ThreadDetail, ctx: PromptContext, job: Job, onText: (raw: string) => void): Promise<string> {
  const { signal } = job.abort
  if (aiReady.value) return askReply(ctx, { signal, onText, cue: job.cue, also: ideaNote(ctx.variables.user) })
  await wait(1200, signal)
  return sampleReply(thread.messages.length)
}

/** 回覆建議：他順便寫了就存起來；用備用 API 的這時才去問，不等它。 */
async function suggest(chatId: string, messageId: string, list: string[]): Promise<void> {
  if (list.length) await saveIdeas(chatId, messageId, list)
  else if (aiReady.value && ideaMode.when === 'auto' && ideaApi() === 'backup') void makeIdeas(chatId)
}

/** 存成氣泡，執行他順手做的事。 */
async function finish({ contact }: ThreadDetail, ctx: PromptContext, { raw, replacing, cue }: { raw: string; replacing: string[]; cue?: string }): Promise<void> {
  const { text, found } = parseReply(raw, tags())
  const { char: charName, user: userName } = ctx.variables
  const did = await runActions(found, { chatId: contact.id, characterId: contact.characterId, personaId: contact.personaId, charName, userName }, contact.links)
  const turn = newId()
  const bubbles: NewMessage[] = splitBubbles(text, [charName, contact.name], ctx.mode === 'interact').map((line) => ({ from: 'them', text: line, turn, ...(cue ? { cue: true } : {}) }))
  if (did.length && !bubbles.length) bubbles.push({ from: 'them', text: '', turn })
  if (!bubbles.length) throw new AiError('empty')
  if (did.length) bubbles.at(-1)!.did = did
  const away = viewing.value !== contact.id
  const saved = await (await repo()).add(contact.id, bubbles, { replace: replacing, unread: away ? bubbles.length : 0 })
  await suggest(contact.id, saved.at(-1)!.id, readIdeas(found.filter((f) => f.tag === IDEA_TAG).map((f) => f.text).join('\n'), userName))
  emit('chat:reply-finished', { chatId: contact.id, messageId: saved.at(-1)!.id })
  if (away) showMessage({ name: contact.name, seed: contact.seed, avatarId: contact.avatarId, to: featureRoute('chat', 'room', { id: contact.id }) }, bubbles.map((b) => b.text).filter(Boolean).join(' ') || did[0])
}

/** 讓他回覆。again：重新生成上一次的回覆，成功後才換掉舊的。cue：他為了這件事主動來說，沒成功就算了，不顯示錯誤。 */
export async function reply(chatId: string, again = false, cue?: string): Promise<void> {
  cancel(chatId)
  dropIdeas(chatId)
  const job: Job = { abort: new AbortController(), raw: '', keep: false, cue }
  jobs.set(chatId, job)
  delete failures[chatId]
  live[chatId] = { bubbles: [], replacing: [], roll: Math.random() }
  const current = (): boolean => jobs.get(chatId) === job
  try {
    const thread = await (await repo()).getThread(chatId)
    if (!thread || !current() || isBlocked(thread.contact)) return
    const replacing = again ? lastTurn(thread.messages).map((m) => m.id) : []
    live[chatId].replacing = replacing
    thread.messages = thread.messages.filter((m) => !replacing.includes(m.id))
    const ctx = await contextFor(thread)
    const { char } = ctx.variables
    const raw = await ask(thread, ctx, job, (full) => {
      job.raw = full
      if (current()) live[chatId].bubbles = splitBubbles(parseReply(full, tags()).text, [char, thread.contact.name], ctx.mode === 'interact')
    }).catch((err) => {
      // 按了停止：已經寫出來的留著。
      if (job.keep && current() && live[chatId].bubbles.length) return job.raw
      throw err
    })
    if (current()) await finish(thread, ctx, { raw, replacing, cue })
  } catch (err) {
    if (!current() || job.abort.signal.aborted) return
    console.warn('[chat] reply failed', err)
    if (!cue) failures[chatId] = err instanceof AiError ? err.kind : 'http'
  } finally {
    if (current()) {
      jobs.delete(chatId)
      delete live[chatId]
    }
  }
}

/** 丟掉寫到一半的回覆（例如你又傳了新的一句，要連新的一起看）。 */
export function cancel(chatId: string): void {
  const job = jobs.get(chatId)
  jobs.delete(chatId)
  delete live[chatId]
  job?.abort.abort()
}

/** 停在這裡：已經寫出來的留著。 */
export function stop(chatId: string): void {
  const job = jobs.get(chatId)
  if (!job) return
  job.keep = true
  job.abort.abort()
}
