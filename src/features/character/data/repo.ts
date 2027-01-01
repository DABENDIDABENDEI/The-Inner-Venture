import type { Filing } from '@/core/identity'
import type { CardInput, CharCard } from '../types'

export interface CharacterRepo {
  list(): Promise<CharCard[]>
  get(id: string): Promise<CharCard | undefined>
  save(card: CardInput): Promise<CharCard>
  /** 一次替好幾位加上、拿掉標籤，或收藏。 */
  file(ids: string[], filing: Filing): Promise<void>
  remove(id: string): Promise<void>
}
