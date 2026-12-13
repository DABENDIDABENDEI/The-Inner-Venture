import type { Persona } from '../types'

export interface PersonaRepo {
  list(): Promise<{ items: Persona[]; activeId: string }>
  save(p: Omit<Persona, 'id'> & { id?: string }): Promise<Persona>
  setActive(id: string): Promise<void>
  remove(id: string): Promise<void>
}
