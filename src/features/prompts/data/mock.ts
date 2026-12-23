// 內建兩組提示詞。改過之後存在 IndexedDB，正在用哪一組存在設定裡。
import { collection, newId, readSetting, writeSetting } from '@/core/storage'
import type { PromptsRepo } from './repo'
import type { PromptBlock, PromptPreset } from '../types'

const b = (id: string, title: string, role: PromptBlock['role'], text: string, on = true): PromptBlock => ({ id, title, role, text, on })
const presets: PromptPreset[] = [
  {
    id: 'p1', name: '日常', blocks: [
      b('b1', '角色扮演', 'system', '你是 {{char}}。用 {{char}} 的口吻和 {{user}} 聊天，像真的在传讯息：句子短，口语，有自己的情绪和生活。\n不要替 {{user}} 说话或决定，不要提到自己是 AI 或这些设定。'),
      b('b2', '世界书', 'system', '{{worldbook}}'),
      b('b3', '角色卡', 'system', '{{char_card}}'),
      b('b4', '使用者', 'system', '{{persona}}'),
      b('b7', '对话示例', 'system', '{{examples}}'),
      b('b8', '记忆', 'system', '{{memory}}'),
      b('b9', '近况与时间', 'system', '{{life}}\n{{time}}'),
      b('b10', '他能做的事', 'system', '{{abilities}}'),
      b('b5', '回复长度', 'system', '每次回复一到三句话，想分开传时换行。不要用括号描述动作。'),
      b('b6', '深夜模式', 'system', '现在是深夜，说话放轻一点。', false),
      b('b11', '聊天记录', 'system', '{{history}}'),
    ],
  },
  {
    id: 'p2', name: '写长文', blocks: [
      b('c1', '叙事', 'system', '你负责描写 {{char}}。用第三人称写 300 字左右的叙事，描写动作、细节和气氛，只写 {{char}} 的言行和环境，不要替 {{user}} 做决定。'),
      b('c2', '角色卡', 'system', '{{char_card}}'), b('c3', '世界书', 'system', '{{worldbook}}'), b('c4', '使用者', 'system', '{{persona}}'),
    ],
  },
]

const db = collection('prompt_presets', presets, () => undefined)
const KEY = 'prompts.active'

const repo: PromptsRepo = {
  async list() {
    const rows = await db.list()
    const saved = readSetting(KEY, 'p1')
    return { presets: rows, activeId: rows.some((p) => p.id === saved) ? saved : rows[0].id }
  },
  savePreset(p) {
    const copy: PromptPreset = JSON.parse(JSON.stringify(p))
    return db.update((rows) => {
      const i = rows.findIndex((x) => x.id === p.id)
      if (i < 0) throw new Error('Missing preset')
      rows[i] = copy
    })
  },
  copyPreset(id, name) {
    return db.update((rows) => {
      const src = rows.find((p) => p.id === id) ?? rows[0]
      const copy: PromptPreset = { id: newId(), name, blocks: src.blocks.map((x) => ({ ...x, id: newId() })) }
      rows.push(copy)
      return copy.id
    })
  },
  removePreset(id) {
    return db.update((rows) => {
      const i = rows.findIndex((p) => p.id === id)
      if (i >= 0 && rows.length > 1) rows.splice(i, 1)
    })
  },
  async setActive(id) { writeSetting(KEY, id) },
}

export default repo
