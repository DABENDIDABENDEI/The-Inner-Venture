export interface WorldEntry { id: string; title: string; keys: string[]; content: string; on: boolean; always: boolean }
export interface WorldBook { id: string; name: string; note: string; on: boolean; entries: WorldEntry[] }
