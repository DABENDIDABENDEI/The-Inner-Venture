// 郵局：時間到了把信送到；送到他那裡的，他過一陣子回信。baby机 沒開著時到的，下次打開補送。
import { reactive } from 'vue'
import { aiReady } from '@/core/ai'
import { emit } from '@/core/events'
import { isUsable, loadRepo, type ShareCard } from '@/core/feature'
import { i18n } from '@/core/i18n'
import { callMe, listCharacters, meFor } from '@/core/identity'
import { wording } from '@/core/wording'
import type { LettersRepo } from '../data/repo'
import type { HisLetter, Letter, LetterDraft } from '../types'
import { hisLetter } from './write'

const MINUTE = 60_000
const HOUR = 60 * MINUTE
const t = (key: string, args: Record<string, unknown> = {}): string => i18n.global.t(`letters.${key}`, args)
export const lettersRepo = (): Promise<LettersRepo> => loadRepo<LettersRepo>('letters')
/** 正在寫信的角色；沒回成的信。 */
export const writing = reactive<Record<string, boolean>>({})
export const failed = reactive<Record<string, boolean>>({})
const nameOf = async (id: string): Promise<string | undefined> => (await listCharacters()).find((c) => c.id === id)?.name

export const cardOf = (x: Letter, name: string, opened: boolean): ShareCard => ({
  title: x.title || t('untitled'), note: x.from === 'me' ? t('card.mine') : t('card.his', { name }), icon: 'mail',
  text: x.from === 'me' ? t('card.myText', { title: x.title, text: x.body }) : t(opened ? 'card.hisText' : 'card.sealedText', { title: x.title, text: x.body }),
  link: { feature: 'letters', screen: 'letter', query: { id: x.id } },
})

/** 寄出你寫的信。reply：請他回信。 */
export async function send(draft: LetterDraft, arriveAt: number): Promise<Letter> {
  const sent = await (await lettersRepo()).send({ ...draft, sheet: { ...draft.sheet }, from: 'me', arriveAt })
  if (arriveAt <= Date.now()) await check()
  return sent
}
async function save(id: string, his: HisLetter, arriveAt: number, replyTo?: string): Promise<Letter> {
  const { hours: _, ...rest } = his
  const sent = await (await lettersRepo()).send({ ...rest, from: id, to: 'me', arriveAt, ...(replyTo ? { replyTo } : {}) })
  if (arriveAt <= Date.now()) await check()
  return sent
}
/** 請他寫一封。用一次 API；失敗會丟出去給畫面顯示。 */
export async function ask(id: string, topic: string, arriveAt: number): Promise<Letter | undefined> {
  if (writing[id]) return
  writing[id] = true
  try {
    const letter = await hisLetter({ id, topic, arriveAt, letters: await (await lettersRepo()).list() })
    return await save(id, letter, Math.max(arriveAt, Date.now()))
  } finally { writing[id] = false }
}
/** 他在聊天裡自己寫好的一封，不用再問 API。 */
export const mailed = (id: string, his: HisLetter, arriveAt: number): Promise<Letter> => save(id, his, arriveAt)

/** 回你的信。now：直接送到，不用等。 */
export async function reply(letterId: string, now = false): Promise<boolean> {
  const repo = await lettersRepo()
  const mine = await repo.get(letterId)
  if (!mine?.delivered || !mine.replyAt || writing[mine.to] || !aiReady.value) return false
  writing[mine.to] = true
  failed[letterId] = false
  try {
    const letter = await hisLetter({ id: mine.to, letters: await repo.list(), reply: mine, ...(now ? { arriveAt: Date.now() } : {}) })
    // 寫的時候這封信可能已經被刪掉了，就不寄。
    if (!(await repo.get(letterId))?.replyAt) return false
    await repo.update(letterId, { replyAt: undefined })
    await save(mine.to, letter, now ? Date.now() : Date.now() + Math.round((letter.hours ?? 3) * HOUR), letterId)
    return true
  } catch (err) {
    console.warn('[letters] reply failed', err)
    failed[letterId] = true
    return false
  } finally { writing[mine.to] = false }
}

async function deliver(x: Letter, now: number): Promise<void> {
  const repo = await lettersRepo()
  if (x.to !== 'me') return repo.update(x.id, { delivered: true, openedAt: Math.max(x.arriveAt, x.writtenAt), replyAt: now + Math.round((4 + Math.random() * 26) * MINUTE) })
  await repo.update(x.id, { delivered: true })
  const name = x.from === 'me' ? '' : await nameOf(x.from)
  const notice = { from: 'letters', text: name ? t('notice.his', { name }) : t('notice.mine') }
  if (name) emit('companion:tell', { characterId: x.from, text: x.say ?? '', share: cardOf(x, name, false), notice })
  else emit('notice:new', notice)
}
/** 他的信送到一天了你還沒打開，他會在聊天裡問一次。 */
async function remind(now: number): Promise<void> {
  const repo = await lettersRepo()
  const x = (await repo.list()).find((l) => l.from !== 'me' && !l.sample && l.delivered && !l.openedAt && !l.asked && now - l.arriveAt > 24 * HOUR)
  if (!x || !await nameOf(x.from)) return
  await repo.update(x.id, { asked: true })
  emit('companion:cue', { characterId: x.from, topic: 'letters/letters', about: wording('letters.ai.unread', { user: callMe(await meFor({ characterId: x.from })) }) })
}
/** 認識的紀念日：他自己寫一封，當天晚一點送到。用一次 API。 */
export async function markDay(characterId: string, n: number, now = Date.now()): Promise<void> {
  if (!isUsable('letters') || !aiReady.value) return
  const user = callMe(await meFor({ characterId }))
  await ask(characterId, wording('letters.ai.day', { user, n }), Math.min(now + Math.round((1 + Math.random() * 4) * HOUR), new Date(now).setHours(23, 30, 0, 0)))
}

const tries = new Map<string, number>()
let running: Promise<void> | undefined
async function round(now: number): Promise<void> {
  const repo = await lettersRepo()
  for (const x of await repo.list()) if (!x.delivered && x.arriveAt <= now) await deliver(x, now)
  await remind(now)
  if (!aiReady.value) return
  const known = new Set((await listCharacters()).map((c) => c.id))
  for (const x of await repo.list()) {
    const n = tries.get(x.id) ?? 0
    if (!x.replyAt || x.replyAt + n * 10 * MINUTE > now || n > 1 || !known.has(x.to)) continue
    if (!(await reply(x.id))) tries.set(x.id, n + 1)
  }
}
/** 同一時間只跑一輪，信才不會送兩次。 */
export async function check(now = Date.now()): Promise<void> {
  if (!isUsable('letters')) return
  await running?.catch(() => {})
  running = round(now)
  await running.finally(() => { running = undefined })
}
