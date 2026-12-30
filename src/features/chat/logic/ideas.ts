// 回覆建議：替你想接下來可以回什麼。主 API 時跟著角色的回覆一起寫（同一次輸出），備用 API 時等他回完另外問一次；換一批都是另外問。
import { reactive, watch } from 'vue'
import { backupReady, profileFor } from '@/core/ai'
import { loadRepo } from '@/core/feature'
import { callMe, meFor } from '@/core/identity'
import { i18n } from '@/core/i18n'
import { askOnce, callMember, fillNames, getCard } from '@/core/prompt'
import { readSetting, writeSetting } from '@/core/storage'
import { wording } from '@/core/wording'
import type { ChatRepo, ThreadDetail } from '../data/repo'
import type { ChatContact, ChatMessage } from '../types'
import { scriptOf } from './script'

/** when：auto＝他回完就有，manual＝打開時才想。api：用哪一組。 */
export interface IdeaMode { when: 'auto' | 'manual'; api: 'main' | 'backup' }
export const IDEA_TAG = 'options'
const RECENT = 24
const ABOUT = 1500
const MOST = 6

export const ideaMode = reactive<IdeaMode>({ when: 'auto', api: 'main', ...readSetting<Partial<IdeaMode>>('chat.ideas', {}) })
watch(ideaMode, (v) => writeSetting('chat.ideas', { ...v }))
/** 選了備用但還沒設定好，就當作主要的。 */
export const ideaApi = (): IdeaMode['api'] => (ideaMode.api === 'backup' && backupReady.value ? 'backup' : 'main')

/** 正在想的對話，和上一次有沒有失敗。放在畫面外面，離開聊天室也會想完。 */
export const thinking = reactive<Record<string, boolean>>({})
export const ideaFailed = reactive<Record<string, boolean>>({})
const jobs = new Map<string, AbortController>()
const repo = (): Promise<ChatRepo> => loadRepo<ChatRepo>('chat')

/** 一行一句。編號、引號、開頭的名字拿掉，重複的只留一個。 */
export function readIdeas(text: string, user = ''): string[] {
  const lines = text.split('\n').map((l) => {
    const line = l.replace(/^\s*(?:[-•·]|\*(?=\s)|\d+\s*[.、)）:：](?!\d))\s*/, '').trim()
    const own = user && [`${user}：`, `${user}:`].find((n) => line.startsWith(n))
    return (own ? line.slice(own.length).trim() : line).replace(/^(?:「([^「」]*)」|『([^『』]*)』|"([^"]*)"|“([^“”]*)”)$/, (_, ...g: string[]) => g.slice(0, 4).find((x) => x !== undefined) ?? '').trim()
  }).filter((l) => l && !/^<\/?\w+>$/.test(l))
  return [...new Set(lines)].slice(0, MOST)
}

/** 還算數的那一批：之後又有人說話，就過期了。 */
export function currentIdeas(contact: Pick<ChatContact, 'ideas'> | undefined, messages: ChatMessage[]): string[] {
  const { ideas } = contact ?? {}
  return ideas && ideas.for === messages.at(-1)?.id ? ideas.list : []
}

/** 請主 API 在回覆後面順便寫。不是這個方式時沒有這段。 */
export function ideaNote(user: string): string | undefined {
  if (ideaMode.when !== 'auto' || ideaApi() !== 'main') return
  return `${wording('chat.ideas.along', { user })}\n<${IDEA_TAG}>\n…\n…\n…\n…\n</${IDEA_TAG}>`
}

export async function saveIdeas(chatId: string, messageId: string, list: string[]): Promise<void> {
  await (await repo()).update(chatId, { ideas: { for: messageId, list } })
}

/** 對方是誰：一對一是他的角色卡，群聊是每位成員的，平分長度。 */
async function others(contact: ChatContact, user: string): Promise<{ char: string; about: string }> {
  const seats = contact.members?.map((m) => ({ id: m.id, name: callMember(m) })) ?? [{ id: contact.characterId, name: '' }]
  const cards = await Promise.all(seats.map((s) => getCard(s.id)))
  const names = seats.map((s, i) => s.name || cards[i]?.name || contact.name)
  const about = cards.map((card, i) => {
    const text = fillNames([card?.tagline, card?.description, card?.personality, card?.scenario].filter(Boolean).join('\n'), { user, char: names[i] }).slice(0, ABOUT / seats.length)
    return text && contact.members ? `【${names[i]}】${text}` : text
  }).filter(Boolean).join('\n')
  return { char: names.join('、'), about }
}
async function question({ contact, messages }: ThreadDetail): Promise<{ system: string; content: string; user: string }> {
  const me = await meFor(contact)
  const user = callMe(me)
  const { char, about } = await others(contact, user)
  const t = (key: string): string => i18n.global.t(`chat.ideas.${key}`, { user, char })
  const old = currentIdeas(contact, messages)
  const content = [
    me?.bio && `${t('aboutUser')}\n${me.bio.slice(0, ABOUT)}`,
    about && `${t('aboutChar')}\n${about}`,
    `${t('recent')}\n${scriptOf(contact, messages.slice(-RECENT), { user, char }).join('\n')}`,
    old.length && `${t('old')}\n${old.join('\n')}`,
  ].filter(Boolean).join('\n\n')
  return { system: wording('chat.ideas.system', { user, char }), content, user }
}

/** 停掉正在想的（例如你已經說了下一句）。 */
export function dropIdeas(chatId: string): void {
  jobs.get(chatId)?.abort()
  jobs.delete(chatId)
  delete thinking[chatId]
  delete ideaFailed[chatId]
}

/** 另外問一次。已經有一批時會換成別的。 */
export async function makeIdeas(chatId: string): Promise<void> {
  dropIdeas(chatId)
  const abort = new AbortController()
  jobs.set(chatId, abort)
  thinking[chatId] = true
  try {
    const thread = await (await repo()).getThread(chatId)
    const last = thread?.messages.at(-1)
    if (!thread || !last) return
    const { system, content, user } = await question(thread)
    const list = readIdeas(await askOnce(system, content, { signal: abort.signal, profile: profileFor(ideaApi()) }), user)
    if (jobs.get(chatId) !== abort) return
    if (!list.length) throw new Error('No ideas')
    await saveIdeas(chatId, last.id, list)
  } catch (err) {
    if (jobs.get(chatId) !== abort) return
    console.warn('[chat] ideas failed', err)
    ideaFailed[chatId] = true
  } finally {
    if (jobs.get(chatId) === abort) {
      jobs.delete(chatId)
      delete thinking[chatId]
    }
  }
}
