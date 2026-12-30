// 聊天裡用到的：可以分享的頁、日記本現在在誰那裡、他在聊天裡直接寫。
import type { ChatLinkContext, ShareCard } from '@/core/feature'
import { i18n } from '@/core/i18n'
import { listCharacters } from '@/core/identity'
import { cardOf, diaryRepo, finish } from './flow'
import { stamp } from './write'

const t = (key: string, args: Record<string, unknown> = {}): string => i18n.global.t(`diary.links.${key}`, args)
const MOST = 20

export async function sharePages(characterId?: string): Promise<ShareCard[]> {
  if (!characterId) return []
  const [rows, cards] = await Promise.all([diaryRepo().then((r) => r.pages(characterId)), listCharacters()])
  const name = cards.find((c) => c.id === characterId)?.name ?? ''
  return rows.map((p, i) => cardOf(p, i + 1, name)).reverse().slice(0, MOST)
}

export async function stateText(characterId: string | undefined, user: string): Promise<string> {
  if (!characterId) return ''
  const book = await (await diaryRepo()).book(characterId)
  if (!book || book.sample) return t('none', { user })
  return t(book.holder === 'him' ? 'withHim' : 'withUser', { user, since: stamp(book.since) })
}

/** 日記本在他那裡，或還沒有日記本（他開一本，寫第一頁）時才寫得進去。 */
export async function writeHere(text: string, { characterId, charName, post }: ChatLinkContext): Promise<string | false> {
  if (!characterId || !text.trim()) return false
  const repo = await diaryRepo()
  const old = await repo.book(characterId)
  if (!old) await repo.start(characterId)
  else if (old.holder !== 'him') return false
  if (!old) await repo.hand(characterId, Date.now())
  const page = await finish(characterId, { text: text.trim(), stickers: [], notes: [], say: '' }, true)
  if (!page) return false
  const card = cardOf(page, (await repo.pages(characterId)).length, charName)
  if (!post) return t('wrote')
  post({ share: card })
  return false
}
