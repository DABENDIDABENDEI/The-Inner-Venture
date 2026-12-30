// 群聊：建群、進群、離開、改群暱稱和禁言。群也是一段對話，存在同一個集合裡，差別是有 members、沒有 characterId。
import { listCharacters, meFor } from '@/core/identity'
import { newId } from '@/core/storage'
import type { ChatContact, NewMessage } from '../types'
import { groupName, memberOf, reseat } from '../logic/group'
import type { GroupRepo, ThreadDetail } from './repo'

/** 對話列的讀寫，由 mock.ts 給。 */
export interface GroupStore {
  rows(): Promise<{ contact: ChatContact; last?: { at: number } }[]>
  get(id: string): Promise<ThreadDetail | undefined>
  patch(id: string, change: (contact: ChatContact) => void): Promise<void>
  insert(contact: ChatContact): Promise<void>
  post(id: string, messages: NewMessage[]): Promise<unknown>
}

const seatsOf = async (ids: string[]) => {
  const cards = await listCharacters()
  return ids.flatMap((id) => { const card = cards.find((c) => c.id === id); return card ? [memberOf(card)] : [] })
}
const joined = (ids: string[]): NewMessage => ({ from: 'me', text: '', event: { kind: 'join', by: 'me', to: ids.join(',') } })

export const groupRepo = (store: GroupStore): GroupRepo => ({
  async createGroup({ members: ids, name = '' }) {
    const members = await seatsOf(ids)
    if (!members.length) throw new Error('No members')
    const id = newId()
    const contact: ChatContact = { id, name: '', nickname: name.trim(), seed: members[0].seed, status: '', members, personaId: (await meFor({}))?.id }
    await store.insert({ ...contact, name: groupName(contact) })
    await store.post(id, [joined(members.map((m) => m.id))])
    return id
  },
  async seat(id, ids) {
    const cards = await seatsOf(ids)
    let moved: ReturnType<typeof reseat>
    await store.patch(id, (c) => {
      const old = (c.members ?? []).filter((m) => ids.includes(m.id))
      moved = reseat(c, [...old, ...cards.filter((n) => !old.some((m) => m.id === n.id))])
    })
    if (!moved) return
    const { joined: came, gone } = moved
    await store.post(id, [
      ...gone.map((m): NewMessage => ({ from: 'me', text: '', event: { kind: 'leave', to: m.id } })),
      ...(came.length ? [joined(came.map((m) => m.id))] : []),
    ])
  },
  setMember: (id, characterId, patch) => store.patch(id, (c) => {
    const member = c.members?.find((m) => m.id === characterId)
    if (member) Object.assign(member, patch)
  }),
  async groupsWith(characterId) {
    const mine = (await store.rows()).filter((r) => r.contact.members?.some((m) => m.id === characterId))
    const found = await Promise.all(mine.sort((a, b) => (b.last?.at ?? 0) - (a.last?.at ?? 0)).map((r) => store.get(r.contact.id)))
    return found.filter((x): x is ThreadDetail => !!x)
  },
})
