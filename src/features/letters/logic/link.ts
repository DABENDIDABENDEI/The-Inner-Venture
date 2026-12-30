// 聊天裡用到的：可以分享的信、還在路上的、他在聊天裡直接寫一封。
import type { ChatLinkContext, ShareCard } from '@/core/feature'
import { i18n } from '@/core/i18n'
import { listCharacters } from '@/core/identity'
import type { Letter } from '../types'
import { cardOf, lettersRepo, mailed } from './post'
import { readWhen } from '@/core/talk'
import { lookFor, stamp } from './write'

const HOUR = 3_600_000
const t = (key: string, args: Record<string, unknown> = {}): string => i18n.global.t(`letters.links.${key}`, args)

/** 你拆過的、你寫的。沒拆的不列，不會先看到內容。 */
export async function shareLetters(characterId?: string): Promise<ShareCard[]> {
  const [rows, cards] = await Promise.all([lettersRepo().then((r) => r.list()), listCharacters()])
  return rows.filter((x) => (x.from === characterId && x.openedAt) || (x.from === 'me' && x.to === characterId)).slice(0, 20)
    .map((x) => cardOf(x, cards.find((c) => c.id === x.from)?.name ?? '', true))
}
export async function onTheWay(characterId: string | undefined, user: string): Promise<string> {
  if (!characterId) return ''
  const rows = (await (await lettersRepo()).list()).filter((x) => x.from === characterId && !x.delivered)
  const now = t('now', { now: stamp(Date.now()) })
  return `${now}${rows.length ? t('way', { user, list: rows.map((x) => t('one', { title: x.title, at: stamp(x.arriveAt) })).join('；') }) : t('noWay', { user })}`
}

const same = (a: Letter, title: string, body: string): boolean => a.body === body || (!!title && a.title === title && !a.delivered)
export interface Said { when?: string; title?: string; body: string }
/** 第一行「送達時間｜標題」，下面是信。 */
export function readSaid(text: string): Said {
  const [first = '', ...rest] = text.trim().split('\n')
  const head = first.split(/[｜|]/)
  const when = readWhen(head[0]) !== undefined
  if (head.length < 2 && !when) return { body: text.trim() }
  return { when: head[0].trim(), title: (head[1] ?? '').trim().replace(/^[《「]|[》」]$/g, ''), body: rest.join('\n').trim() }
}
export async function mailHere(said: Said, { characterId }: ChatLinkContext): Promise<Letter | undefined> {
  const { body, title = '' } = said
  if (!characterId || !body) return
  const mine = (await (await lettersRepo()).list()).filter((x) => x.from === characterId)
  if (mine.some((x) => same(x, title, body))) return
  const arriveAt = (said.when && readWhen(said.when)) || Date.now() + HOUR
  return mailed(characterId, { ...lookFor(characterId), title: title.slice(0, 24), body: body.slice(0, 4000), say: '' }, arriveAt)
}
