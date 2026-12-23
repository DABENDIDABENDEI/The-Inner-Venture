// 通用角色卡格式（V1／V2／V3）和這裡的角色卡互轉。內嵌的世界書原樣交給世界書功能處理。
import type { CardInput } from '../types'
import { emptyCard } from './card'

type Json = Record<string, unknown>
export interface Embedded { name?: string; entries: Json[] | Record<string, Json>; [key: string]: unknown }
export interface Imported { card: CardInput; book?: Embedded }

const text = (v: unknown): string => (typeof v === 'string' ? v.replace(/\r\n/g, '\n').trim() : '')
const list = (v: unknown): string[] => (Array.isArray(v) ? v.map(text).filter(Boolean) : [])
const object = (v: unknown): Json => (v && typeof v === 'object' && !Array.isArray(v) ? v as Json : {})
const ROLES = ['system', 'user', 'assistant']

function bookOf(data: Json, name: string): Embedded | undefined {
  const raw = object(data.character_book)
  const entries = Array.isArray(raw.entries) ? raw.entries as Json[] : Object.values(object(raw.entries)) as Json[]
  // 「指定深度的提示」這裡沒有單獨的欄位，變成一條固定生效的條目，效果相同。
  const depth = object(object(data.extensions).depth_prompt)
  if (text(depth.prompt)) {
    const role = Math.max(0, ROLES.indexOf(text(depth.role)))
    entries.push({ keys: [], comment: name, content: text(depth.prompt), constant: true, enabled: true, extensions: { position: 4, depth: Number(depth.depth ?? 4), role } })
  }
  return entries.length ? { ...raw, name: text(raw.name) || name, entries } : undefined
}

/** 看不懂的內容會丟錯。 */
export function fromSt(json: unknown): Imported {
  const root = object(json)
  const data = root.data ? object(root.data) : root
  const name = text(data.name) || text(root.char_name)
  if (!name) throw new Error('Not a character card')
  const own = object(object(data.extensions).baby)
  return {
    card: {
      ...emptyCard(), name, seed: Math.abs([...name].reduce((n, c) => n + c.codePointAt(0)!, 0)) % 6,
      tagline: text(own.tagline), tags: list(data.tags).slice(0, 8), description: text(data.description ?? root.char_persona), personality: text(data.personality),
      scenario: text(data.scenario ?? root.world_scenario), greeting: text(data.first_mes ?? root.char_greeting), greetings: list(data.alternate_greetings),
      examples: text(data.mes_example ?? root.example_dialogue), systemPrompt: text(data.system_prompt), finalPrompt: text(data.post_history_instructions),
      creator: text(data.creator), creatorNotes: text(data.creator_notes ?? root.creatorcomment),
    },
    book: bookOf(data, name),
  }
}

export function toSt(card: CardInput, book?: unknown, version: 2 | 3 = 2): Json {
  const data: Json = {
    name: card.name, description: card.description, personality: card.personality, scenario: card.scenario, first_mes: card.greeting,
    mes_example: card.examples, creator_notes: card.creatorNotes, system_prompt: card.systemPrompt, post_history_instructions: card.finalPrompt,
    alternate_greetings: card.greetings, tags: card.tags, creator: card.creator, character_version: '',
    extensions: { baby: { tagline: card.tagline } }, ...(book ? { character_book: { extensions: {}, ...book } } : {}),
    ...(version === 3 ? { group_only_greetings: [] } : {}),
  }
  return { spec: `chara_card_v${version}`, spec_version: `${version}.0`, data }
}
