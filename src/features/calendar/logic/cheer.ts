// 完成計劃後，常陪你的角色來留一句；你回了，他再接著說。放在畫面外面，離開日曆也會做完。
// 一位角色一次請求；幾件一起做完時等一下，一次說完。已經留過的不會再留。
import { reactive } from 'vue'
import { aiReady } from '@/core/ai'
import { isUsable, loadRepo } from '@/core/feature'
import { i18n } from '@/core/i18n'
import { callMe, companionFor, getMe, listCharacters, listPeople, meFor, type CharacterSummary } from '@/core/identity'
import { speakAs } from '@/core/prompt'
import { readSetting, writeSetting } from '@/core/storage'
import { wording } from '@/core/wording'
import type { CalendarRepo } from '../data/repo'
import { CHEERS } from '../data/samples'
import type { Remark, Task } from '../types'
import { hoursOf } from './hours'
import { todayKey, toNum } from './dates'

/** 完成後最多幾位角色來留言；0 是不要。 */
export const CHEER_MANY = [0, 1, 3] as const
const MANY = 'calendar.cheer'
export const cheerMany = (): number => readSetting<number>(MANY, 1)
export const setCheerMany = (n: number): void => writeSetting(MANY, n)

export interface Done { id: string; date: string }
/** 等一下再開口：可能會接著打勾下一件，或是按錯了又取消。 */
const WAIT = 5000
/** 補記很久以前的，不用特地來說。 */
const LATE_DAYS = 2
const repo = (): Promise<CalendarRepo> => loadRepo<CalendarRepo>('calendar')
const keyOf = ({ id, date }: Done): string => `${id}/${date}`
/** 每件計劃下面誰正在寫。 */
export const writing = reactive<Record<string, string[]>>({})
export const writersOf = (x: Done): string[] => writing[keyOf(x)] ?? []
async function asWriter<T>(list: Done[], name: string, run: () => Promise<T>): Promise<T> {
  for (const x of list) (writing[keyOf(x)] ??= []).push(name)
  try { return await run() } finally {
    for (const x of list) writing[keyOf(x)].splice(writing[keyOf(x)].indexOf(name), 1)
  }
}

interface ChatSource { latestWith(id: string): Promise<{ contact: { links?: Record<string, boolean>; block?: { until?: number } } } | undefined> }
/** 被拉黑的、不讓他知道計劃的，不會來。 */
async function welcome(characterId: string): Promise<boolean> {
  if (!isUsable('chat')) return true
  const contact = (await (await loadRepo<ChatSource>('chat')).latestWith(characterId))?.contact
  return !contact || (!(contact.block && !contact.block.until) && contact.links?.['calendar/tasks'] !== false)
}
/** 約你做這件事的那位先來，再來是常陪你的，其他的照最近聊天。 */
async function pickWho(plans: Task[], many: number): Promise<CharacterSummary[]> {
  const [cards, him, people] = await Promise.all([listCharacters(), companionFor('calendar'), listPeople()])
  const recent = people.filter((p) => p.talkedAt).sort((a, b) => b.talkedAt! - a.talkedAt!).map((p) => p.id)
  const order = [...cards.filter((c) => plans.some((k) => k.by === c.name)).map((c) => c.id), him?.id, ...recent]
  const who: CharacterSummary[] = []
  for (const id of new Set(order)) {
    const card = cards.find((c) => c.id === id)
    if (who.length < many && card && await welcome(card.id)) who.push(card)
  }
  return who
}

const planText = (k: Task): string => [hoursOf(k), k.name, k.focus && i18n.global.t('calendar.focus.note', { n: k.focus }), k.note && `（${k.note}）`].filter(Boolean).join(' ')
const talkText = (talk: Remark[]): string => talk.map((r) => `${r.name}：${r.text}`).join('\n')
/** 「1. …」一行一件；只有一件時整段就是那一句。 */
export function readLines(raw: string, count: number): string[] {
  const rows = raw.split('\n').map((x) => x.trim()).filter(Boolean)
  const bare = (x: string): string => x.replace(/^\s*\d+\s*[.、:：)）]\s*/, '')
  if (count === 1) return [rows.map(bare).join(' ')]
  const out: string[] = Array.from({ length: count }, () => '')
  rows.forEach((row) => { const n = Number(/^(\d+)\s*[.、:：)）]/.exec(row)?.[1]); if (n >= 1 && n <= count) out[n - 1] = bare(row) })
  // 沒照編號寫，就照順序對。
  return out.some(Boolean) ? out : rows.slice(0, count)
}
async function say(card: CharacterSummary, key: string, args: Record<string, unknown>, sample: number): Promise<string> {
  if (aiReady.value) return speakAs(card.id, wording(`calendar.ai.${key}`, { user: callMe(await meFor({ characterId: card.id })), ...args }))
  await new Promise((r) => { setTimeout(r, 1200) })
  return CHEERS[sample % CHEERS.length]
}
const asHim = ({ id, name, seed, avatarId }: CharacterSummary) => ({ from: 'him' as const, characterId: id, name, seed, avatarId, fresh: true })

/** 一位角色替這幾件各留一句。 */
async function cheer(card: CharacterSummary, date: string, plans: Task[], talk: Remark[]): Promise<Remark[]> {
  return asWriter(plans.map((k) => ({ id: k.id, date })), card.name, async () => {
    const list = plans.length === 1 ? planText(plans[0]) : plans.map((k, i) => `${i + 1}. ${planText(k)}`).join('\n')
    const before = talkText(talk.filter((r) => plans.some((k) => k.id === r.planId)))
    const raw = await say(card, plans.length === 1 ? 'cheer' : 'cheerAll', { list, talk: before || '—' }, talk.length)
    const lines = aiReady.value ? readLines(raw, plans.length) : plans.map((_, i) => CHEERS[(talk.length + i) % CHEERS.length])
    const said = plans.flatMap((k, i) => (lines[i]?.trim() ? [{ ...asHim(card), planId: k.id, date, text: lines[i].trim() }] : []))
    if (!said.length) throw new Error('Empty reply')
    return (await repo()).addRemarks(said)
  })
}

/** 有人留言了，畫面不在這裡時跳橫幅。 */
type Tell = (said: Remark[], plans: Task[]) => void
async function flush(list: Done[], tell: Tell): Promise<void> {
  for (const date of new Set(list.map((x) => x.date))) {
    if (toNum(todayKey()) - toNum(date) > LATE_DAYS) continue
    const { tasks, remarks } = await (await repo()).getDayPlan('me', date)
    const plans = tasks.filter((k) => k.done && list.some((x) => x.id === k.id && x.date === date) && !remarks.some((r) => r.planId === k.id && r.from === 'him'))
    if (!plans.length) continue
    for (const card of await pickWho(plans, cheerMany())) {
      const now = (await (await repo()).getDayPlan('me', date)).remarks
      tell(await cheer(card, date, plans, now), plans)
    }
  }
}
let waiting: Done[] = []
let timer: ReturnType<typeof setTimeout> | undefined
export function onDone(x: Done, tell: Tell): void {
  if (!cheerMany()) return
  waiting.push(x)
  clearTimeout(timer)
  timer = setTimeout(() => {
    const list = waiting
    waiting = []
    flush(list, tell).catch((err) => console.warn('[calendar] remark failed', err))
  }, WAIT)
}

/** 手動請一位角色來留言。 */
export async function inviteRemark({ id, date }: Done, characterId: string): Promise<void> {
  const card = (await listCharacters()).find((c) => c.id === characterId)
  const { tasks, remarks } = await (await repo()).getDayPlan('me', date)
  const plan = tasks.find((k) => k.id === id)
  if (card && plan) await cheer(card, date, [plan], remarks)
}
/** 你在下面說了一句：回誰，誰就接著說；沒有指定就是最後說話的那位，還沒有人就找常陪你的。 */
export async function answerRemark({ id, date }: Done, text: string, to?: Remark): Promise<void> {
  const me = await getMe()
  const before = await (await repo()).getDayPlan('me', date)
  const plan = before.tasks.find((k) => k.id === id)
  if (!plan) return
  await (await repo()).addRemarks([{ from: 'me', planId: id, date, text, name: me?.name ?? '', seed: me?.seed ?? 4, avatarId: me?.avatarId, to: to?.name }])
  const talk = before.remarks.filter((r) => r.planId === id)
  const last = to?.characterId ?? [...talk].reverse().find((r) => r.from === 'him')?.characterId
  const card = last ? (await listCharacters()).find((c) => c.id === last) : (await pickWho([plan], 1))[0]
  if (!card || !await welcome(card.id)) return
  await asWriter([{ id, date }], card.name, async () => {
    const now = (await (await repo()).getDayPlan('me', date)).remarks.filter((r) => r.planId === id)
    const said = readLines(await say(card, 'answer', { list: planText(plan), talk: talkText(now), said: text }, now.length), 1)[0]?.trim()
    if (!said) throw new Error('Empty reply')
    await (await repo()).addRemarks([{ ...asHim(card), planId: id, date, text: said, to: me?.name }])
  })
}
