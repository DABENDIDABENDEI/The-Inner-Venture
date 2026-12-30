// 他的回覆。放在畫面外面，所以離開聊天室也會繼續寫完；沒在看時加未讀並提醒。
import { reactive, ref } from 'vue'
import { AiError, aiReady } from '@/core/ai'
import { emit } from '@/core/events'
import { featureRoute, loadRepo } from '@/core/feature'
import { askReply, callMember, contextFor, type PromptContext } from '@/core/prompt'
import { newId } from '@/core/storage'
import { lastTurn } from '@/core/talk'
import { wording } from '@/core/wording'
import { showMessage } from '@/ui'
import type { ChatRepo, ThreadDetail } from '../data/repo'
import { sampleReply } from '../data/samples'
import type { ChatContact, ChatMessage, NewMessage } from '../types'
import { isBlocked } from './block'
import { calledBy, lastSaid, shouldReply, whoIs } from './group'
import { dropIdeas, IDEA_TAG, ideaApi, ideaMode, ideaNote, makeIdeas, readIdeas, saveIdeas } from './ideas'
import { readReply, toMessages } from './speak'
import type { Turn } from './turns'

export type Failure = AiError['kind']
/** roll：每次回覆抽一次，決定「正在輸入」顯示哪一句。 */
export interface Live { bubbles: Turn[]; replacing: string[]; roll: number }
/** cue：剛發生的事，他是為了這件事主動來說的。 */
interface Job { abort: AbortController; raw: string; keep: boolean; cue?: string }

/** 正在回覆的對話，和目前寫到哪裡。 */
export const live = reactive<Record<string, Live>>({})
export const failures = reactive<Record<string, Failure>>({})
/** 現在開著的聊天室。 */
export const viewing = ref('')
const jobs = new Map<string, Job>()
const repo = (): Promise<ChatRepo> => loadRepo<ChatRepo>('chat')

function wait(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(resolve, ms)
    signal.addEventListener('abort', () => { clearTimeout(timer); reject(new Error('aborted')) })
  })
}

/** 群聊：誰一定要說話。每人都說，或被 @ 的那幾位。 */
function rollCall({ members = [], talk }: ChatContact, messages: ChatMessage[]): string | undefined {
  const open = members.filter((m) => !m.muted)
  const called = calledBy(lastSaid(messages), open)
  const names = (talk === 'each' ? open : called).map(callMember).join('、')
  if (!names) return
  return talk === 'called' ? wording('chat.group.only', { names }) : wording('chat.group.everyone', { names })
}
/** 還沒設定 API 時的示範：群聊由兩位成員各說一句。 */
function sample({ contact, messages }: ThreadDetail): string {
  const n = messages.length
  if (!contact.members) return sampleReply(n)
  const open = contact.members.filter((m) => !m.muted)
  return open.map((_, i) => open[(n + i) % open.length]).slice(0, 2).map((m, i) => `${callMember(m)}：${sampleReply(n + i)}`).join('\n')
}

async function ask(thread: ThreadDetail, ctx: PromptContext, job: Job, onText: (raw: string) => void): Promise<string> {
  const { signal } = job.abort
  const also = [rollCall(thread.contact, thread.messages), ideaNote(ctx.variables.user)].filter(Boolean).join('\n')
  if (aiReady.value) return askReply(ctx, { signal, onText, cue: job.cue, also })
  await wait(1200, signal)
  return sample(thread)
}

/** 回覆建議：他順便寫了就存起來；用備用 API 的這時才去問，不等它。 */
async function suggest(chatId: string, messageId: string, list: string[]): Promise<void> {
  if (list.length) await saveIdeas(chatId, messageId, list)
  else if (aiReady.value && ideaMode.when === 'auto' && ideaApi() === 'backup') void makeIdeas(chatId)
}

/** 存成氣泡，執行他順手做的事。 */
async function finish({ contact }: ThreadDetail, ctx: PromptContext, { raw, replacing, cue }: { raw: string; replacing: string[]; cue?: string }): Promise<void> {
  const said = readReply(raw, contact, ctx)
  const bubbles = (await toMessages(said, contact, ctx, newId())).map((m) => (cue ? { ...m, cue: true } : m))
  if (!bubbles.length) throw new AiError('empty')
  const away = viewing.value !== contact.id
  const saved = await (await repo()).add(contact.id, bubbles, { replace: replacing, unread: away ? bubbles.length : 0 })
  await suggest(contact.id, saved.at(-1)!.id, readIdeas(said.found.filter((f) => f.tag === IDEA_TAG).map((f) => f.text).join('\n'), ctx.variables.user))
  emit('chat:reply-finished', { chatId: contact.id, messageId: saved.at(-1)!.id })
  if (away) banner(contact, bubbles)
}
/** 不在聊天室裡時，從上面滑下來。群聊顯示最後說話的那位。 */
function banner(contact: ChatContact, bubbles: NewMessage[]): void {
  const to = featureRoute('chat', 'room', { id: contact.id })
  const last = bubbles.filter((b) => b.text).at(-1)
  const who = whoIs(contact, last?.who)
  const text = who ? `${callMember(who)}：${last!.text}` : bubbles.map((b) => b.text).filter(Boolean).join(' ') || bubbles.at(-1)?.did?.[0]
  if (text) showMessage({ name: contact.name, seed: (who ?? contact).seed, avatarId: (who ?? contact).avatarId, to }, text)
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
    const raw = await ask(thread, ctx, job, (full) => {
      job.raw = full
      if (current()) live[chatId].bubbles = readReply(full, thread.contact, ctx, true).lines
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

/** 你說完話以後。群聊設成被 @ 才說時，沒叫到人就不回。 */
export async function answer(chatId: string): Promise<void> {
  const thread = await (await repo()).getThread(chatId)
  if (thread && shouldReply(thread.contact, thread.messages)) await reply(chatId)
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
