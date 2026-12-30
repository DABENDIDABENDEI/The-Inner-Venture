// 請 AI 整理他記得的事、重新想一想你們的關係、翻聊天補小本子。每一件都有自己的提示詞，在提示詞 App 可以改。
import { callMe, listCharacters, meFor } from '@/core/identity'
import { i18n } from '@/core/i18n'
import { askAs, askOnce, callMember } from '@/core/prompt'
import { newId } from '@/core/storage'
import { wording } from '@/core/wording'
import type { ThreadDetail } from '../data/repo'
import type { ContactPatch } from '../types'
import { nextBond, nextNotes } from './bond'
import { scriptOf } from './script'
import { readTurns } from './turns'

const RECENT = 80
const NEAR = 40

export type Chore = 'memory' | 'bond' | 'notes'
const userOf = async ({ contact }: ThreadDetail): Promise<string> => callMe(await meFor(contact))

async function memory(thread: ThreadDetail): Promise<ContactPatch> {
  const { contact, messages } = thread
  const t = (key: string): string => i18n.global.t(`chat.memory.${key}`)
  const [user, cards] = await Promise.all([userOf(thread), listCharacters()])
  // 備註名只有你看得到，整理時用他的本名。
  const char = cards.find((c) => c.id === contact.characterId)?.name ?? contact.name
  const lines = scriptOf(contact, messages.slice(-RECENT), { user, char })
  const system = contact.members ? wording('chat.memory.groupSystem', { group: contact.name, names: contact.members.map(callMember).join('、'), user }) : wording('chat.memory.system', { char, user })
  const old = contact.memory?.trim()
  const content = [old && `${t('old')}\n${old}`, `${t('recent')}\n${lines.join('\n')}`].filter(Boolean).join('\n\n')
  return { memory: (await askOnce(system, content)).trim() }
}

/** 用他自己的身分想。他可能直接回答，也可能習慣性地寫成標記，兩種都收。 */
async function think(thread: ThreadDetail, key: string, tag: string): Promise<string> {
  const { members } = thread.contact
  const { text, found } = await askAs({ ...thread, messages: thread.messages.slice(-NEAR) }, wording(key, { user: await userOf(thread) }))
  const out = found.filter((f) => f.tag === tag).map((f) => f.text).join('\n') || (members ? readTurns(text, members, []).lines.map((l) => l.text).join('\n') : text)
  if (!out.trim()) throw new Error('Empty reply')
  return out
}

/** 做一件整理的事，回傳要存回對話的內容。 */
export async function tidy(what: Chore, thread: ThreadDetail): Promise<(now: ThreadDetail['contact']) => ContactPatch> {
  if (what === 'memory') {
    const patch = await memory(thread)
    return () => patch
  }
  if (what === 'bond') {
    const text = await think(thread, 'chat.bond.ask', 'bond')
    return ({ bond }) => ({ bond: nextBond(bond, text) })
  }
  const text = await think(thread, 'chat.notes.ask', 'plan')
  return ({ notes }) => ({ notes: nextNotes(notes, text, 'him', newId) })
}
