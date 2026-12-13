import type { CharCard } from '../types'

export interface CharacterRepo {
  list(): Promise<CharCard[]>
  get(id: string): Promise<CharCard | undefined>
  save(card: Omit<CharCard, 'id'> & { id?: string }): Promise<CharCard>
  remove(id: string): Promise<void>
}
