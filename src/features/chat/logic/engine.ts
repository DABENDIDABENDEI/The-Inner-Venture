// 他的回覆。放在畫面外面，所以離開聊天室也會繼續寫完；沒在看時加未讀並提醒。
import { reactive, ref } from 'vue'
import { toolLabel, type AgentTool } from '@/core/agent'
import { AiError, aiReady, type AiMessage } from '@/core/ai'
import { emit } from '@/core/events'
import { featureRoute, loadRepo, type CardRef } from '@/core/feature'
import { i18n, labeled } from '@/core/i18n'
import { cardTag } from '@/core/links'
import { askReply, callMember, contextFor, type PromptContext } from '@/core/prompt'
import { newId } from '@/core/storage'
import { lastTurn } from '@/core/talk'
import { wording } from '@/core/wording'
import { showMessage } from '@/ui'
import type { ChatRepo, ThreadDetail } from '../data/repo'
import { sampleReply } from '../data/samples'
import type { ChatContact, ChatMessage, NewMessage } from '../types'
import { beside, plain, settle, toolsOf, work, worked, type Said } from './agent'
import { isBlocked } from './block'
import { calledBy, lastSaid, shouldReply, whoIs } from './group'
import { dropIdeas, IDEA_TAG, ideaApi, ideaMode, ideaNote, makeIdeas, readIdeas, saveIdeas } from './ideas'
import { settleQuotes } from './quote'
import { readReply, toMessages } from './speak'
import { forgetPicks, stickerTag } from './sticker'
import type { Turn } from './turns'

export type Failure = AiError['kind']
/** roll：每次回覆抽一次，決定「正在輸入」顯示哪一句。turn：這次回覆的編號，存進去的訊息也是這個，畫面才不會同時出現兩份。 */
export interface Live { turn: string; bubbles: Turn[]; replacing: string[]; roll: number }
/** cue：剛發生的事，他是為了這件事主動來說的。 */
/** dropping：重新生成時會一起換掉的卡片（還沒拆的紅包）。 */
interface Written { rounds: Said[]; replacing: string[]; dropping: CardRef[]; cue?: string; turn: string }
interface Job { abort: AbortController; rounds: Said[]; keep: boolean; cue?: string; tools: AgentTool[] }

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

/** 正在寫的內容要顯示的樣子。 */
const linesOf = (rounds: Said[], { contact, messages }: ThreadDetail, ctx: PromptContext): Turn[] => rounds.flatMap(({ raw, steps }) => [
  ...settleQuotes(readReply(raw, contact, ctx, true).lines, messages),
  ...(steps.length ? [{ text: '', who: steps[0].who, steps: steps.map((x) => ({ ...x })) }] : []),
])

async function ask(thread: ThreadDetail, before: ChatMessage[], ctx: PromptContext, job: Job, onRounds: (rounds: Said[]) => void): Promise<Said[]> {
  const { signal } = job.abort
  if (!aiReady.value) { await wait(1200, signal); return [plain(sample(thread))] }
  // 他們自己聊起來的時候，誰想說誰說。
  const call = job.cue ? undefined : rollCall(thread.contact, thread.messages)
  const once = (more: AiMessage[], note: string, onText: (raw: string) => void): Promise<string> =>
    askReply(ctx, { signal, onText, cue: job.cue, more, also: [call, note, ideaNote(ctx.variables.user)].filter(Boolean).join('\n') })
  const { tools } = job
  if (!tools.length) return [plain(await once([], '', (raw) => onRounds([plain(raw)])))]
  return work({ thread, before, ctx, tools, signal, ask: once, onRounds, onWait: (step) => {
    if (viewing.value !== thread.contact.id) banner(thread.contact, [{ from: 'them', text: i18n.global.t('chat.agent.wants', { what: toolLabel(tools.find((x) => x.name === step.tool)!) }), who: step.who }])
  } })
}

/** 回覆建議：他順便寫了就存起來；用備用 API 的這時才去問，不等它。 */
async function suggest(chatId: string, messageId: string, list: string[]): Promise<void> {
  if (list.length) await saveIdeas(chatId, messageId, list)
  else if (aiReady.value && ideaMode.when === 'auto' && ideaApi() === 'backup') void makeIdeas(chatId)
}

/** 一輪一輪排好：說的話、用了哪些工具、工具放進來的東西。 */
async function collect(rounds: Said[], { contact, messages }: ThreadDetail, ctx: PromptContext, turn: string): Promise<{ bubbles: NewMessage[]; ideas: string; acted: boolean }> {
  const bubbles: NewMessage[] = []
  let ideas = ''
  let acted = false
  for (const { raw, steps, extras } of rounds) {
    const said = readReply(raw, contact, ctx)
    ideas = said.found.filter((f) => f.tag === IDEA_TAG).map((f) => f.text).join('\n')
    acted ||= said.found.some((f) => f.tag !== IDEA_TAG)
    bubbles.push(...await toMessages({ ...said, lines: settleQuotes(said.lines, messages) }, contact, ctx, turn))
    if (steps.length) bubbles.push({ from: 'them', text: '', turn, steps: settle(steps), ...(steps[0].who ? { who: steps[0].who } : {}) })
    bubbles.push(...extras.map(({ who, extra: { text = '', ...x } }) => ({ from: 'them' as const, text, turn, ...(who ? { who } : {}), ...x })))
  }
  return { bubbles, ideas, acted }
}
/** 存成氣泡，執行他順手做的事。 */
async function finish(thread: ThreadDetail, ctx: PromptContext, { rounds, replacing, dropping, cue, turn }: Written): Promise<void> {
  const { contact } = thread
  // 換掉的那次發的紅包先收回，這次才能再發。
  if (dropping.length && rounds.some((r) => r.raw.trim())) emit('chat:dropped', { refs: dropping })
  const { bubbles: all, ideas, acted } = await collect(rounds, thread, ctx, turn)
  const bubbles = all.map((m) => (cue ? { ...m, cue: true } : m))
  if (!bubbles.length && !acted) throw new AiError('empty')
  // 只做了事、沒說話，例如直接打電話過來。
  if (!bubbles.length) return void (replacing.length && await (await repo()).add(contact.id, [], { replace: replacing }))
  const away = viewing.value !== contact.id
  const saved = await (await repo()).add(contact.id, bubbles, { replace: replacing, unread: away ? bubbles.filter((b) => !b.steps).length : 0 })
  await suggest(contact.id, saved.at(-1)!.id, readIdeas(ideas, ctx.variables.user))
  emit('chat:reply-finished', { chatId: contact.id, messageId: saved.at(-1)!.id })
  if (away) banner(contact, bubbles)
}
/** 不在聊天室裡時，從上面滑下來。群聊顯示最後說話的那位。 */
export function banner(contact: ChatContact, bubbles: NewMessage[]): void {
  const to = featureRoute('chat', 'room', { id: contact.id })
  const said = (b: NewMessage): string => (b.sticker ? stickerTag(b.sticker.name) : b.text || cardTag(b.share))
  const last = bubbles.filter(said).at(-1)
  const who = whoIs(contact, last?.who)
  const text = who ? labeled(callMember(who), said(last!)) : bubbles.map(said).filter(Boolean).join(' ') || bubbles.at(-1)?.did?.[0]
  if (text) showMessage({ name: contact.name, seed: (who ?? contact).seed, avatarId: (who ?? contact).avatarId, to }, text)
}

/** 問他並存起來。中途停下或出錯時，寫好的和做好的都留著；真的什麼都沒有才算失敗。 */
async function answerOnce(chatId: string, job: Job, again: boolean, current: () => boolean): Promise<void> {
  const thread = await (await repo()).getThread(chatId)
  if (!thread || !current() || isBlocked(thread.contact)) return
  const before = thread.messages
  const replacing = again ? lastTurn(before).map((m) => m.id) : []
  live[chatId].replacing = replacing
  const dropping = before.flatMap((m) => (replacing.includes(m.id) && m.share?.view ? [m.share.view] : []))
  thread.messages = before.filter((m) => !replacing.includes(m.id))
  // 他自己主動來說話時不用工具，免得你沒在看時一直用 API。
  job.tools = job.cue ? [] : toolsOf(thread.contact)
  thread.contact = beside(thread.contact, job.tools)
  const ctx = await contextFor(thread)
  let failed: unknown
  const rounds = await ask(thread, before, ctx, job, (now) => {
    job.rounds = now
    if (current()) live[chatId].bubbles = linesOf(now, thread, ctx)
  }).catch((err) => {
    const kept = job.keep && live[chatId]?.bubbles.length
    if (!current() || (!kept && !worked(job.rounds))) throw err
    if (!kept) failed = err
    return job.rounds
  })
  if (current()) await finish(thread, ctx, { rounds, replacing, dropping, cue: job.cue, turn: live[chatId].turn })
  if (failed) throw failed
}

/** 讓他回覆。again：重新生成上一次的回覆，成功後才換掉舊的。cue：他為了這件事主動來說，沒成功就算了，不顯示錯誤。 */
export async function reply(chatId: string, again = false, cue?: string): Promise<void> {
  cancel(chatId)
  dropIdeas(chatId)
  forgetPicks()
  const job: Job = { abort: new AbortController(), rounds: [], keep: false, cue, tools: [] }
  jobs.set(chatId, job)
  delete failures[chatId]
  live[chatId] = { turn: newId(), bubbles: [], replacing: [], roll: Math.random() }
  const current = (): boolean => jobs.get(chatId) === job
  try {
    await answerOnce(chatId, job, again, current)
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
