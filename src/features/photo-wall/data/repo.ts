import type { Photo } from '../types'

export interface PhotoRepo {
  list(): Promise<Photo[]>
  add(src: string, caption: string): Promise<Photo>
  remove(id: string): Promise<void>
}
