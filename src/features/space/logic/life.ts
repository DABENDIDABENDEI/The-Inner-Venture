// 空間裡發生的事：你發了動態，被叫來的角色一個接一個留言，路人陸續路過；廣場一次熱鬧一陣子。
// 放在畫面外面，離開空間也會做完。
import { reactive } from 'vue'
import { loadRepo } from '@/core/feature'
import { companionFor, listCharacters, listMe, type CharacterSummary } from '@/core/identity'
import { newId } from '@/core/storage'
import type { SpaceRepo } from '../data/repo'
import type { NewComment, Passer, Someone, SpaceComment, SpacePost } from '../types'
import { arrived, asOf, commentTimes, postTimes } from './flow'
import { paperFor } from './look'
import { type CrowdLine, splitScenes } from './parse'
import { crowdOn, hisComment, hisPost, passerReply, squareBatch } from './voices'

const MIN = 60_000
const BATCH = 6
export const spaceRepo = (): Promise<SpaceRepo> => loadRepo<SpaceRepo>('space')
/** 正在進行的事：廣場在叫人、哪位角色在寫動態、每則動態下誰正在寫留言。 */
export const busy = reactive<{ square: boolean; posting: string; writing: Record<string, string[]> }>({ square: false, posting: '', writing: {} })

async function writing<T>(postId: string, name: string, run: () => Promise<T>): Promise<T> {
  (busy.writing[postId] ??= []).push(name)
  try { return await run() } finally {
    const list = busy.writing[postId]
    list.splice(list.indexOf(name), 1)
  }
}
/** 現在看得到的那一則：還沒到的留言不能讓人先知道。 */
async function current(id: string): Promise<SpacePost> {
  const post = asOf(await (await spaceRepo()).feed(), Date.now()).find((p) => p.id === id)
  if (!post) throw new Error('not found')
  return post
}
const allNames = async (): Promise<string[]> => [...(await listCharacters()).map((c) => c.name), ...(await listMe()).items.map((p) => p.name)]
/** 關注的和最近見過的路人，讓他們有機會再出現。 */
async function regulars(max: number): Promise<Passer[]> {
  const all = await (await spaceRepo()).passers()
  return [...all.filter((p) => p.followed), ...all.filter((p) => !p.followed).reverse()].slice(0, max)
}
const npc = (p: Passer): Someone => ({ author: 'passer', passerId: p.id })

/** 角色在這則動態下留一句。at：之後才出現。 */
async function hisTurn(postId: string, card: CharacterSummary, target?: SpaceComment, at?: number): Promise<void> {
  const r = await spaceRepo()
  const him: Someone = { author: 'him', characterId: card.id }
  const say = async (): Promise<void> => {
    const post = await current(postId)
    const text = await hisComment(target ? { ...post, comments: [...post.comments.filter((c) => c.id !== target.id), target] } : post, card.id, target)
    await r.comment(postId, [{ ...him, text, ...(target ? { replyTo: target.id } : {}), ...(at ? { at } : {}) }])
    if (post.characterId === card.id) return
    await r.cheer(postId, [him])
    if (post.author === 'me' && post.personaId) await r.visit(post.personaId, [{ ...him, at: Date.now() }])
  }
  await (at ? say() : writing(postId, card.name, say))
}

/** 把路人的話排好時間，接在他要回的那句後面。 */
function place(lines: CrowdLine[], met: Passer[], post: Pick<SpacePost, 'comments'>, from: number): (NewComment & { id: string; at: number })[] {
  const times = commentTimes(lines.length, from)
  const ids = new Map(post.comments.map((c) => [c.who.name, c.id]))
  return lines.flatMap((l, i) => {
    const p = met.find((x) => x.name === l.name)
    if (!p) return []
    const row = { ...npc(p), id: newId(), text: l.text, at: times[i], ...(ids.has(l.to) ? { replyTo: ids.get(l.to) } : {}) }
    ids.set(l.name, row.id)
    return [row]
  })
}

/** 路人來了：留言陸續出現，喜歡慢慢變多。有人接了角色的話，那位角色會回一句。 */
export async function gather(postId: string): Promise<void> {
  const r = await spaceRepo()
  const taken = await allNames()
  const post = await current(postId)
  const { lines, likes, lookers } = await crowdOn(post, await regulars(6), taken)
  const met = await r.meet([...lines, ...lookers.map((name) => ({ name }))].filter((x) => !taken.includes(x.name)))
  const rows = place(lines, met, post, Date.now())
  await r.comment(postId, rows)
  await r.cheer(postId, met.slice(0, 5).map(npc), likes)
  if (post.author === 'me' && post.personaId) await r.visit(post.personaId, met.map((p) => ({ ...npc(p), at: rows.find((c) => c.passerId === p.id)?.at ?? Date.now() + Math.round(Math.random() * 8 * MIN) })))
  const hooked = rows.find((c) => post.comments.some((x) => x.id === c.replyTo && x.author === 'him'))
  const card = hooked && (await listCharacters()).find((c) => c.id === post.comments.find((x) => x.id === hooked.replyTo)?.characterId)
  if (!hooked || !card) return
  const who = met.find((p) => p.id === hooked.passerId)!
  await hisTurn(postId, card, { ...hooked, time: '', who }, hooked.at + Math.round((1 + Math.random()) * MIN))
}

/** 你發了動態：叫來的角色輪流留言（後面的看得到前面的），再來是路人。有人沒來不影響其他人。 */
export async function afterPublish(postId: string, asks: string[], passers: boolean): Promise<void> {
  const cards = await listCharacters()
  for (const card of asks.flatMap((id) => cards.find((c) => c.id === id) ?? [])) {
    await hisTurn(postId, card).catch((err) => console.warn('[space] reply failed', err))
  }
  if (passers) await gather(postId).catch((err) => console.warn('[space] passers failed', err))
}

/** 你留言之後誰會回：你回的那位；沒有特別回誰就是發動態的人；自己的動態則是最後留言的那位，再來是叫來看的。 */
function listener(post: SpacePost, said: SpaceComment): Someone | undefined {
  const target = post.comments.find((c) => c.id === said.replyTo)
  if (target && target.author !== 'me') return target
  if (post.author !== 'me') return post
  return post.comments.filter((c) => c.author !== 'me').at(-1) ?? (post.asks?.[0] ? { author: 'him', characterId: post.asks[0] } : undefined)
}
export async function answer(postId: string, commentId: string): Promise<void> {
  const r = await spaceRepo()
  const post = await current(postId)
  const said = post.comments.find((c) => c.id === commentId)
  if (!said) return
  const who = listener(post, said)
  const passer = who?.author === 'passer' ? (await r.passers()).find((p) => p.id === who.passerId) : undefined
  if (passer) {
    const text = await writing(postId, passer.name, () => passerReply(post, passer, said))
    await r.comment(postId, [{ ...npc(passer), text, replyTo: commentId }])
    return
  }
  const card = (await listCharacters()).find((c) => c.id === who?.characterId) ?? (post.author === 'me' ? await companionFor('space') : undefined)
  if (card) await hisTurn(postId, card, said)
}

/** 存一則角色的動態：文字裡的【圖】配一張小插圖，喜歡慢慢變多。 */
export async function addHisPost(characterId: string, raw: string): Promise<void> {
  const { text, scenes } = splitScenes(raw)
  if (!text && !scenes.length) return
  const crowd = { n: 4 + Math.floor(Math.random() * 24), from: Date.now(), over: 120 * MIN }
  await (await spaceRepo()).add([{ author: 'him', characterId, text, photos: [], scenes, paper: paperFor(text, scenes), crowd }])
}
/** 叫他發一則。 */
export async function askPost(characterId: string): Promise<void> {
  busy.posting = characterId
  try {
    const already = (await (await spaceRepo()).feed()).filter((p) => p.characterId === characterId).length
    await addHisPost(characterId, await hisPost(characterId, already))
  } finally { busy.posting = '' }
}

/** 一位角色也在逛廣場，在其中一則留言。 */
async function dropBy(ids: string[]): Promise<void> {
  const cards = await listCharacters()
  const seen = asOf(await (await spaceRepo()).feed(), Date.now()).find((p) => ids.includes(p.id))
  if (seen && cards.length) await hisTurn(seen.id, cards[Math.floor(Math.random() * cards.length)])
}
/** 讓廣場熱鬧一陣子：幾則馬上看得到，其餘接下來幾個小時陸續出現。 */
export async function livenUp(): Promise<void> {
  if (busy.square) return
  busy.square = true
  try {
    const r = await spaceRepo()
    const [taken, known, feed] = await Promise.all([allNames(), regulars(6), r.feed()])
    const recent = feed.filter((p) => p.author === 'passer').slice(0, 20).map((p) => p.text)
    const batch = (await squareBatch(BATCH, recent, known, taken)).filter((p) => !taken.includes(p.name))
    const met = await r.meet(batch.flatMap((p) => [p, ...p.comments]).filter((x) => !taken.includes(x.name)))
    const times = postTimes(batch.length, Date.now())
    const ids = await r.add(batch.flatMap((p, i) => {
      const who = met.find((x) => x.name === p.name)
      if (!who) return []
      const at = times[i]
      return [{
        ...npc(who), text: p.text, topic: p.topic, photos: [], scenes: p.scene ? [p.scene] : [], paper: paperFor(p.text, p.scene ? [p.scene] : []), at,
        crowd: { n: p.likes, from: at, over: 150 * MIN }, comments: place(p.comments, met, { comments: [] }, at + MIN),
      }]
    }))
    await r.tidy()
    void dropBy(ids).catch((err) => console.warn('[space] drop by failed', err))
  } finally { busy.square = false }
}
/** 排好但還沒出現的路人動態。 */
export const waiting = (posts: SpacePost[], now: number): number => posts.filter((p) => p.author === 'passer' && !arrived(p, now)).length
