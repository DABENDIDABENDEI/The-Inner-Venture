// 可以改的提示詞。每一段登記在功能的 manifest `prompts.texts`（動作的說明自動算進來），內文寫在語言檔；
// 使用者改過的存在設定裡，沒改就用語言檔的。要問 AI 的地方一律用 wording(key, …) 拿內文，畫面和送出的才會是同一份。
import { installed, isUsable, type PromptText } from '@/core/feature'
import { i18n } from '@/core/i18n'
import { readSetting, writeSetting } from '@/core/storage'
import { shallowRef } from 'vue'

export interface TextGroup { id: string; name: string; icon: string; items: PromptText[] }

const KEY = 'prompts.texts'
const saved = shallowRef<Record<string, string>>(readSetting(KEY, {}))
const label = (key: string): string => i18n.global.t(key)

/** 聊天裡把各段接起來的句子，不屬於任何功能。 */
export const CORE_TEXTS: PromptText[] = [
  { key: 'prompt.card', label: 'prompt.texts.card' },
  { key: 'prompt.persona', label: 'prompt.texts.persona', vars: ['user'] },
  { key: 'prompt.examples', label: 'prompt.texts.examples', vars: ['char'] },
  { key: 'prompt.memory', label: 'prompt.texts.memory' },
  { key: 'prompt.life', label: 'prompt.texts.life', vars: ['user'] },
  { key: 'prompt.now', label: 'prompt.texts.now', vars: ['now'] },
  { key: 'prompt.gap', label: 'prompt.texts.gap', vars: ['user', 'time'] },
  { key: 'prompt.abilities', label: 'prompt.texts.abilities', vars: ['user'] },
  { key: 'prompt.did', label: 'prompt.texts.did' },
  { key: 'prompt.goOn', label: 'prompt.texts.goOn', vars: ['char', 'user'] },
  { key: 'prompt.cue', label: 'prompt.texts.cue', vars: ['char', 'user', 'moment'] },
  { key: 'prompt.agent.guide', label: 'prompt.texts.agentGuide', vars: ['user'] },
  { key: 'prompt.agent.did', label: 'prompt.texts.agentDid' },
  { key: 'prompt.agent.result', label: 'prompt.texts.agentResult', vars: ['user', 'results'] },
  { key: 'prompt.agent.last', label: 'prompt.texts.agentLast', vars: ['user'] },
  { key: 'prompt.group.scene', label: 'prompt.texts.groupScene', vars: ['group', 'names', 'user'] },
  { key: 'prompt.group.cards', label: 'prompt.texts.groupCards' },
  { key: 'prompt.group.muted', label: 'prompt.texts.groupMuted', vars: ['char'] },
  { key: 'prompt.group.recall', label: 'prompt.texts.groupRecall', vars: ['user'] },
  { key: 'prompt.group.recent', label: 'prompt.texts.groupRecent' },
  { key: 'prompt.group.style', label: 'prompt.texts.groupStyle', vars: ['names', 'user'] },
  { key: 'prompt.group.tags', label: 'prompt.texts.groupTags' },
  { key: 'prompt.group.final', label: 'prompt.texts.groupFinal', vars: ['names', 'user'] },
  { key: 'prompt.group.goOn', label: 'prompt.texts.groupGoOn', vars: ['names', 'user'] },
  { key: 'prompt.group.cue', label: 'prompt.texts.groupCue', vars: ['names', 'user', 'moment'] },
]

/** 只換認得的 {變數}，其他大括號（例如 JSON 範例）原樣留著。 */
const fill = (text: string, args: Record<string, unknown>): string =>
  text.replace(/{(\w+)}/g, (raw, name: string) => (name in args ? String(args[name]) : raw))

/** 這段現在的內容，變數已經換好。 */
export function wording(key: string, args: Record<string, unknown> = {}): string {
  const own = saved.value[key]
  return own === undefined ? i18n.global.t(key, args) : fill(own, args)
}

/** 語言檔裡的原文，變數留著 {這樣}。 */
export const originalText = ({ key, vars = [] }: PromptText): string => i18n.global.t(key, Object.fromEntries(vars.map((v) => [v, `{${v}}`])))
export const currentText = (text: PromptText): string => saved.value[text.key] ?? originalText(text)
export const isChanged = (key: string): boolean => saved.value[key] !== undefined

/** 改回和原文一樣，或清空，就當作沒改過。 */
export function saveText(text: PromptText, value: string): void {
  const { [text.key]: _, ...rest } = saved.value
  const same = !value.trim() || value.trim() === originalText(text).trim()
  saved.value = same ? rest : { ...rest, [text.key]: value.trim() }
  writeSetting(KEY, saved.value)
}

/** 所有開著的功能登記的提示詞，照功能分組。最常改的對話放最前面，銜接的句子放最後。 */
export function textGroups(): TextGroup[] {
  const own = installed.value.filter((f) => isUsable(f.id)).map((f) => ({
    id: f.id, name: label(f.name), icon: f.icon,
    items: [...(f.prompts?.texts ?? []), ...(f.chat?.actions ?? []).flatMap((a) => [{ key: a.guide, label: a.short, vars: ['user'] }, ...(a.groupGuide ? [{ key: a.groupGuide, label: `${a.short}Group`, vars: ['user'] }] : [])]), ...(f.tools ?? []).map((x) => ({ key: x.guide, label: x.label, vars: ['user'] }))],
  }))
  own.sort((a, b) => Number(b.id === 'chat') - Number(a.id === 'chat'))
  return [...own, { id: 'core', name: label('prompt.texts.title'), icon: 'link', items: CORE_TEXTS }].filter((g) => g.items.length)
}

/** 內容裡少了哪些變數：少了他就看不到那份資料。 */
export const missingVars = (text: PromptText, value: string): string[] => (text.vars ?? []).filter((v) => !value.includes(`{${v}}`))
