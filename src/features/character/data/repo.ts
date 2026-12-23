import type { CardInput, CharCard } from '../types'

export interface CharacterRepo {
  list(): Promise<CharCard[]>
  get(id: string): Promise<CharCard | undefined>
  save(card: CardInput): Promise<CharCard>
  remove(id: string): Promise<void>
}
