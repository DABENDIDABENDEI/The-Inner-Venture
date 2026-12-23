import type { EntrySettings } from '@/core/prompt'
import type { Binding } from '@/core/identity'

export interface WorldEntry extends Partial<EntrySettings> { id: string; title: string; keys: string[]; content: string; on: boolean; always: boolean }
export const designs = ['rain', 'story', 'moon'] as const
export type Design = typeof designs[number]
export type Cover =
  | { kind: 'auto' | 'builtin' }
  | { kind: 'character'; characterId: string }
  | { kind: 'image'; imageId: string }

export interface BookDetails {
  name: string
  note: string
  binding: Binding
  design: Design
  cover: Cover
}

export interface WorldBook extends BookDetails { id: string; on: boolean; entries: WorldEntry[] }
