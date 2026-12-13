import type { PromptsRepo } from './repo'
import type { PromptBlock, PromptPreset } from '../types'

const b = (id: string, title: string, role: PromptBlock['role'], text: string, on = true): PromptBlock => ({ id, title, role, text, on })
let presets: PromptPreset[] = [
  {
    id: 'p1', name: '日常', blocks: [
      b('b1', '角色扮演', 'system', '你是 {{char}}。用 {{char}} 的口吻和 {{user}} 聊天，句子短一点，像传讯息。'),
      b('b2', '世界书', 'system', '{{worldbook}}'),
      b('b3', '角色卡', 'system', '{{char_card}}'),
      b('b4', '使用者', 'system', '{{persona}}'),
      b('b5', '回复长度', 'system', '每次回复一到三句话。不要用括号描述动作。'),
      b('b6', '深夜模式', 'system', '现在是深夜，说话放轻一点。', false),
    ],
  },
  { id: 'p2', name: '写长文', blocks: [b('c1', '叙事', 'system', '用第三人称写一段 300 字左右的故事，描写细节和气氛。'), b('c2', '角色卡', 'system', '{{char_card}}')] },
]
let activeId = 'p1'
const clone = (p: PromptPreset): PromptPreset => ({ ...p, blocks: p.blocks.map((x) => ({ ...x })) })

const repo: PromptsRepo = {
  async list() { return { presets: presets.map(clone), activeId } },
  async savePreset(p) { presets = presets.map((x) => (x.id === p.id ? clone(p) : x)) },
  async setActive(id) { activeId = id },
}

export default repo
