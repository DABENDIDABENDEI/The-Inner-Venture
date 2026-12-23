import { aiReady } from '@/core/ai'
import { callMe, companionFor, getMe, listCharacters, listMe, meFor } from '@/core/identity'
import { i18n } from '@/core/i18n'
import { speakAs } from '@/core/prompt'
import { collection, newId } from '@/core/storage'
import type { SpaceRepo } from './repo'
import type { SpacePerson, SpacePost, StoredComment, StoredPost } from '../types'
import { POSTS, REPLIES } from './samples'

const db = collection<StoredPost>('space_posts', POSTS, () => undefined)
type Who = (x: { author: 'him' | 'me'; characterId?: string; personaId?: string }) => SpacePerson

/** 角色卡刪掉以後，他留下的動態還在，只是認不出是誰。 */
async function whoIs(): Promise<Who> {
  const [cards, { items }, now] = await Promise.all([listCharacters(), listMe(), getMe()])
  return ({ author, characterId, personaId }) => {
    const me = items.find((p) => p.id === personaId) ?? now
    if (author === 'me') return { name: me?.name ?? '', seed: me?.seed ?? 4 }
    const card = cards.find((c) => c.id === characterId)
    return card ? { name: card.name, seed: card.seed, avatarId: card.avatarId } : { name: i18n.global.t('space.someone'), seed: 1 }
  }
}
const show = (p: StoredPost, who: Who): SpacePost => ({ ...p, who: who(p), comments: p.comments.map((c) => ({ ...c, who: who(c) })) })

function edit(id: string, change: (p: StoredPost) => void): Promise<StoredPost> {
  return db.update((rows) => {
    const p = rows.find((x) => x.id === id)
    if (!p) throw new Error('not found')
    change(p)
    return p
  })
}
async function addPost(input: Pick<StoredPost, 'author' | 'characterId' | 'personaId' | 'text' | 'photos' | 'asks'>): Promise<StoredPost> {
  const p: StoredPost = { ...input, id: newId(), time: '', at: Date.now(), likes: 0, liked: false, comments: [] }
  return db.update((rows) => { rows.unshift(p); return p })
}
async function addComment(id: string, input: Pick<StoredComment, 'author' | 'characterId' | 'personaId' | 'text'>) {
  const c: StoredComment = { ...input, id: newId(), time: '', at: Date.now() }
  await edit(id, (p) => { p.comments.push(c) })
  return { ...c, who: (await whoIs())(c) }
}

/** 動態裡出現的你，不一定是他認識的那個你，要說清楚才不會認錯人。 */
async function task(post: SpacePost, characterId: string): Promise<string> {
  const t = (key: string, args: Record<string, unknown> = {}): string => i18n.global.t(`space.${key}`, args)
  const known = await meFor({ characterId })
  const others = new Set([post, ...post.comments].filter((x) => x.author === 'me' && x.personaId && x.personaId !== known?.id).map((x) => x.who.name))
  const lines = post.comments.map((c) => `${c.who.name}：${c.text}`)
  return [
    t('ask', { name: post.who.name, text: post.text, comments: lines.join('\n') || t('noComments') }),
    ...[...others].map((name) => t('stranger', { name, user: callMe(known) })),
  ].join('\n')
}

const repo: SpaceRepo = {
  async profile() {
    const me = await getMe()
    return { me: { id: me?.id ?? '', name: me?.name ?? '', seed: me?.seed ?? 4 }, sign: '今天也有好好想你', visitors: 1314 }
  },
  async feed() {
    const [rows, who] = await Promise.all([db.list(), whoIs()])
    return rows.map((p) => show(p, who))
  },
  async get(id) { return (await repo.feed()).find((p) => p.id === id) },
  async publish(text, photos, asks) {
    return show(await addPost({ author: 'me', personaId: (await getMe())?.id, text, photos: [...photos], asks: [...asks] }), await whoIs())
  },
  async publishAs(characterId, text) { await addPost({ author: 'him', characterId, text, photos: [] }) },
  async toggleLike(id) {
    const p = await edit(id, (x) => {
      x.liked = !x.liked
      x.likes += x.liked ? 1 : -1
    })
    return show(p, await whoIs())
  },
  comment: async (id, text) => addComment(id, { author: 'me', personaId: (await getMe())?.id, text }),
  async replier(id) {
    const [post, cards] = await Promise.all([repo.get(id), listCharacters()])
    if (!post) return
    const find = (cid?: string) => cards.find((c) => c.id === cid)
    if (post.author === 'him') return find(post.characterId)
    return find(post.comments.filter((c) => find(c.characterId)).at(-1)?.characterId) ?? find(post.asks?.find(find)) ?? companionFor('space')
  },
  async awaitReply(id, characterId) {
    const post = await repo.get(id)
    if (!post) throw new Error('not found')
    if (!aiReady.value) await new Promise((r) => setTimeout(r, 1200))
    const text = aiReady.value ? (await speakAs(characterId, await task(post, characterId))).replace(/\n+/g, ' ') : REPLIES[post.comments.length % REPLIES.length]
    if (!text) throw new Error('Empty reply')
    return addComment(id, { author: 'him', characterId, text })
  },
  remove: (id) => db.update((rows) => {
    const i = rows.findIndex((x) => x.id === id)
    if (i >= 0) rows.splice(i, 1)
  }),
}

export default repo
