import type { Note } from '../types'

export interface NotesRepo {
  list(): Promise<Note[]>
  get(id: string): Promise<Note | undefined>
  save(note: Omit<Note, 'id' | 'updatedAt' | 'date'> & { id?: string }): Promise<Note>
  remove(id: string): Promise<void>
}
