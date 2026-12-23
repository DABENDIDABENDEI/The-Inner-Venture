// 提示詞裡的佔位符。文字類直接替換；世界書、角色卡、聊天記錄是「位置」，由 assemble 處理。
import type { PromptContext, SlotName, Variables } from './types'

export const SLOTS: SlotName[] = ['card_system', 'examples', 'memory', 'life', 'time', 'abilities', 'card_final']

const NAMES = 'char|user|char_card|persona|' + SLOTS.join('|')
const pattern = new RegExp(`{{\\s*(${NAMES})\\s*}}`, 'g')

/** 只替換模板中的變數，聊天和角色原文中的標記不再解析。 */
export function substitute(text: string, vars: Variables): string {
  return text.replace(pattern, (_, key: keyof Variables) => vars[key] ?? '')
}

/** 角色卡、開場白裡常見的 {{char}}、{{user}}、<BOT>、<USER>。 */
export function fillNames(text: string, names: { char: string; user: string }): string {
  return text.replace(/{{\s*char\s*}}|<BOT>/gi, () => names.char).replace(/{{\s*user\s*}}|<USER>/gi, () => names.user)
}

export const hasSlot = (blocks: PromptContext['blocks'], slot: string, onlyOn = false): boolean =>
  blocks.some((b) => (!onlyOn || b.on) && new RegExp(`{{\\s*${slot}\\s*}}`).test(b.text))
