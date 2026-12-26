// 提示詞裡的 {{佔位符}}，全部登記在這裡：核心自己的，加上各功能 manifest `prompts.slots` 的。
// 哪些能用、叫什麼、使用者沒寫到時自動補在哪裡，都從這一份來。
import { installed, isUsable, type ChatLinkContext } from '@/core/feature'
import type { PromptContext, Variables } from './types'

/** start＝最前面；before＝聊天記錄之前；after＝聊天記錄之後；end＝最後一句。沒有 place 的不會自動補。 */
export type Place = 'start' | 'before' | 'after' | 'end'
export interface SlotInfo { name: string; label: string; place?: Place }

const core = (name: string, place?: Place): SlotInfo => ({ name, label: `prompt.slots.${name}`, place })
const LEAD = [core('char'), core('user'), core('char_card'), core('worldbook'), core('persona'), core('history'), core('card_system', 'start'), core('examples', 'before'), core('memory', 'before')]
const TAIL = [core('life', 'before'), core('time', 'before'), core('abilities', 'before'), core('card_final', 'end')]
export const CORE_SLOTS = [...LEAD, ...TAIL].map((s) => s.name)

/** 所有佔位符，照自動補上的順序。功能的接在「他記得的事」後面。關掉的功能也列著，才不會把 {{…}} 原樣送出去。 */
export const slotList = (): SlotInfo[] => [...LEAD, ...installed.value.flatMap((f) => f.prompts?.slots ?? []), ...TAIL]
/** 現在能用的，給編輯畫面選。 */
export function usableSlots(): SlotInfo[] {
  return [...LEAD, ...installed.value.filter((f) => isUsable(f.id)).flatMap((f) => f.prompts?.slots ?? []), ...TAIL]
}

/** 各功能的那幾段。某個功能讀不到資料時跳過，不影響聊天。 */
export async function featureSlots(ctx: ChatLinkContext): Promise<Record<string, string>> {
  const list = installed.value.filter((f) => isUsable(f.id)).flatMap((f) => f.prompts?.slots ?? [])
  return Object.fromEntries(await Promise.all(list.map(async (s) => [
    s.name, await s.build(ctx).catch((err) => { console.warn('[prompt] slot failed', s.name, err); return '' }),
  ])))
}

const PATTERN = /{{\s*([a-z][a-z0-9_]*)\s*}}/g

/** 只替換模板中的變數，聊天和角色原文中的標記不再解析。不認得的原樣留著。 */
export function substitute(text: string, vars: Variables): string {
  const known = new Set(slotList().map((s) => s.name))
  return text.replace(PATTERN, (raw, name: string) => (known.has(name) ? vars[name] ?? '' : raw))
}
/** 寫了但沒有這個接口的（打錯字，或功能被拿掉了）。 */
export function unknownSlots(text: string): string[] {
  const known = new Set(usableSlots().map((s) => s.name))
  return [...new Set([...text.matchAll(PATTERN)].map((m) => m[1]))].filter((name) => !known.has(name))
}

/** 角色卡、開場白裡常見的 {{char}}、{{user}}、<BOT>、<USER>。 */
export function fillNames(text: string, names: { char: string; user: string }): string {
  return text.replace(/{{\s*char\s*}}|<BOT>/gi, () => names.char).replace(/{{\s*user\s*}}|<USER>/gi, () => names.user)
}

export const hasSlot = (blocks: PromptContext['blocks'], slot: string, onlyOn = false): boolean =>
  blocks.some((b) => (!onlyOn || b.on) && new RegExp(`{{\\s*${slot}\\s*}}`).test(b.text))
