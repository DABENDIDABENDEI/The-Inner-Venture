// 你拿著他手機的這段時間：看了什麼、找到什麼。放下之後，照設定的機會決定他會不會發現；發現了就在聊天裡來找你。
import { ref } from 'vue'
import { emit } from '@/core/events'
import { i18n } from '@/core/i18n'
import { callMe, meFor } from '@/core/identity'
import { wording } from '@/core/wording'
import type { Catch, HisAppId } from '../types'
import { phoneRepo } from './refresh'

const CHANCE: Record<Catch, number> = { never: 0, some: 0.45, always: 1 }
export const catchOf = (row: { catch?: Catch }): Catch => row.catch ?? 'some'
/** 放下以後過幾秒他才發現，不會一離開就跳出來。 */
const LATER = 6000
const MOST = 6
const t = (key: string, args: Record<string, unknown> = {}): string => i18n.global.t(`his-phone.${key}`, args)

interface Session { id: string; apps: Set<HisAppId>; saw: string[]; sent: boolean }
let now: Session | undefined
let away: ReturnType<typeof setTimeout> | undefined
/** 帶著手機去聊天問他：回來時還是解鎖的。 */
let carrying = false

/** 解鎖中的那支手機是哪位角色的；空的＝都鎖著。放下以後、重新整理以後都會鎖上。 */
export const openedPhone = ref('')
export const lockPhone = (): void => { openedPhone.value = '' }

/** 解鎖了，從現在開始算。 */
export function begin(id: string): void {
  if (now?.id !== id) finish()
  now ??= { id, apps: new Set(), saw: [], sent: false }
}
export function openApp(id: string, app: HisAppId): void { if (now?.id === id) now.apps.add(app) }
/** 看到了什麼，寫成一句話給他看。 */
export function saw(id: string, what: string): void {
  if (now?.id === id && !now.saw.includes(what)) now.saw.push(what)
}
/** 你用他的手機發了訊息：對話裡看得到，他一定會發現。 */
export function sentAs(id: string, what: string): void {
  saw(id, what)
  if (now?.id === id) now.sent = true
}
/** 你自己在聊天裡提起了，他已經知道，不用再「發現」一次。 */
export async function confess(id: string): Promise<void> {
  carrying = true
  if (now?.id !== id) return
  const { saw: list } = now
  now = undefined
  await (await phoneRepo()).caught(id, list)
}

async function react({ id, apps, saw: list, sent }: Session, luck: number): Promise<void> {
  const repo = await phoneRepo()
  const chance = CHANCE[catchOf(await repo.contents(id))]
  if (!chance || (!sent && luck >= chance)) return
  const seen = [...list.slice(-MOST), t('seen.apps', { apps: [...apps].map((a) => t(`apps.${a}`)).join('、') })]
  await repo.caught(id, seen)
  emit('companion:cue', { characterId: id, sure: true, about: wording('his-phone.ai.caught', { user: callMe(await meFor({ characterId: id })), recent: seen.map((x) => `- ${x}`).join('\n') }) })
}
/** 放下手機。只解了鎖、什麼都沒打開不算。 */
export function finish(luck = Math.random(), wait = LATER): void {
  const done = now
  now = undefined
  if (!done?.apps.size) return
  setTimeout(() => { react(done, luck).catch((err) => console.warn('[his-phone] caught failed', err)) }, wait)
}

/** 從手機的一頁到另一頁，中間會卸載再掛上；真的離開了才算放下。 */
export function hold(): void {
  clearTimeout(away)
  carrying = false
}
export function letGo(): void {
  clearTimeout(away)
  away = setTimeout(() => {
    if (!carrying) lockPhone()
    finish()
  }, 1500)
}
