// 誰說什麼。角色用自己的人設和聊天記錄說話（一人一次）；路人一次請 AI 寫一批。沒有設定 API 時用示範句子。
import { aiReady } from '@/core/ai'
import { i18n } from '@/core/i18n'
import { callMe, meFor } from '@/core/identity'
import { askOnce, speakAs } from '@/core/prompt'
import { wording } from '@/core/wording'
import { CHEERS, COMFORTS, HEAVY, HIS_POSTS, REPLIES, SQUARE_POOL } from '../data/samplesCrowd'
import type { Passer, SpaceComment, SpacePost } from '../types'
import { commentText, describe } from './describe'
import { type CrowdReply, parseCrowd, parseSquare, type SquarePost } from './parse'

const t = (key: string, args: Record<string, unknown> = {}): string => i18n.global.t(`space.${key}`, args)
const say = (key: string, args: Record<string, unknown> = {}): string => wording(`space.${key}`, args)
const pause = (): Promise<void> => new Promise((r) => setTimeout(r, 1200))
const oneLine = (s: string): string => s.replace(/\s*\n+\s*/g, ' ').trim()
const shuffle = <T>(list: T[]): T[] => list.map((x) => [Math.random(), x] as const).sort((a, b) => a[0] - b[0]).map(([, x]) => x)
function must(text: string): string {
  if (!text) throw new Error('Empty reply')
  return text
}

/** 動態裡出現的你，不一定是他認識的那個你；路人他也不認識。要說清楚才不會認錯人。 */
async function strangers(post: SpacePost, characterId: string): Promise<string[]> {
  const known = await meFor({ characterId })
  const all = [post, ...post.comments]
  const others = new Set(all.filter((x) => x.author === 'me' && x.personaId && x.personaId !== known?.id).map((x) => x.who.name))
  const passers = new Set(all.filter((x) => x.author === 'passer').map((x) => x.who.name))
  return [
    ...[...others].map((name) => say('stranger', { name, user: callMe(known) })),
    ...(passers.size ? [say('ai.passers', { names: [...passers].join('、') })] : []),
  ]
}

/** 角色在一則動態下留一句。target：要回的那句。 */
export async function hisComment(post: SpacePost, characterId: string, target?: SpaceComment): Promise<string> {
  if (!aiReady.value) {
    await pause()
    return REPLIES[post.comments.length % REPLIES.length]
  }
  const own = post.characterId === characterId
  const task = [
    say(own ? 'askOwn' : 'ask', { name: post.who.name, text: describe(post), comments: commentText(post) }),
    ...(target ? [say('ai.target', { name: target.who.name, text: target.text })] : []),
    ...await strangers(post, characterId),
  ].join('\n')
  return must(oneLine(await speakAs(characterId, task, post.images)))
}

/** 角色自己發一則，照他現在的心情和你們最近聊的事。 */
export async function hisPost(characterId: string, already: number): Promise<string> {
  if (aiReady.value) return must((await speakAs(characterId, say('ai.post'))).trim())
  await pause()
  return HIS_POSTS[already % HIS_POSTS.length]
}

const LINE = { name: '…', bio: '…', text: '…', to: '' }
const regularText = (list: Passer[]): string => list.map((p) => `${p.name}（${p.bio}）`).join('、') || t('ai.none')

/** 幾位路人在一則動態下留言。regulars：認識的路人，可以再來。 */
export async function crowdOn(post: SpacePost, regulars: Passer[], taken: string[]): Promise<CrowdReply> {
  if (!aiReady.value) {
    await pause()
    const said = new Set(post.comments.map((c) => c.text))
    const lines = shuffle(HEAVY.test(post.text) ? COMFORTS : CHEERS).filter((x) => !said.has(x))
    const who = shuffle(regulars)
    return { lines: who.slice(0, 3).flatMap((p, i) => (lines[i] ? [{ name: p.name, bio: p.bio, text: lines[i], to: '' }] : [])), likes: 6 + Math.floor(Math.random() * 20), lookers: who.slice(3, 5).map((p) => p.name) }
  }
  const example = JSON.stringify({ comments: [LINE], likes: 12, lookers: ['…'] })
  const content = say('ai.crowdTask', { name: post.who.name, text: describe(post), comments: commentText(post), regulars: regularText(regulars), taken: taken.join('、') })
  const out = parseCrowd(await askOnce(`${say('ai.crowd')}\n${say('ai.manners')}\n${t('ai.json')}\n${example}`, content, undefined, post.images))
  if (!out.lines.length) throw new Error('Empty reply')
  return out
}

/** 你和某位路人說話，他回一句。 */
export async function passerReply(post: SpacePost, passer: Passer, target: SpaceComment): Promise<string> {
  if (!aiReady.value) {
    await pause()
    const pool = HEAVY.test(target.text) ? COMFORTS : CHEERS
    return pool[post.comments.length % pool.length]
  }
  const system = `${say('ai.passer', { name: passer.name, bio: passer.bio })}\n${say('ai.manners')}`
  const content = say('ai.passerTask', { author: post.who.name, text: describe(post), comments: commentText(post), name: target.who.name, said: target.text })
  return must(oneLine(await askOnce(system, content)))
}

/** 廣場上新的一批。recent：最近有過的，避免重複。 */
export async function squareBatch(count: number, recent: string[], regulars: Passer[], taken: string[]): Promise<SquarePost[]> {
  if (!aiReady.value) {
    await pause()
    const fresh = SQUARE_POOL.filter((p) => !recent.includes(p.text))
    return shuffle(fresh.length ? fresh : SQUARE_POOL).slice(0, count)
  }
  const example = JSON.stringify({ posts: [{ name: '…', bio: '…', topic: '…', text: '…', scene: '…', likes: 23, comments: [LINE] }] })
  const time = new Date().toLocaleString(i18n.global.locale.value, { hour12: false })
  const content = say('ai.squareTask', { n: count, time, recent: recent.join('\n') || t('ai.none'), regulars: regularText(regulars), taken: taken.join('、') })
  const out = parseSquare(await askOnce(`${say('ai.square')}\n${say('ai.manners')}\n${t('ai.json')}\n${example}`, content)).slice(0, count)
  if (!out.length) throw new Error('Empty reply')
  return out
}
